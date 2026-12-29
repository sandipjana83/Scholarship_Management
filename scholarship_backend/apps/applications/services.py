import secrets
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.audit_logs.services import log_action
from apps.eligibility.tasks import run_eligibility_assessment_task
from apps.notifications.services import send_notification
from .models import Application
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape
from apps.documents.models import ApplicationDocument

ALLOWED_TRANSITIONS = {
    Application.Status.DRAFT: {Application.Status.SUBMITTED},
    Application.Status.SUBMITTED: {Application.Status.AI_SCREENED, Application.Status.UNDER_SCRUTINY},
    Application.Status.AI_SCREENED: {Application.Status.UNDER_SCRUTINY},
    Application.Status.UNDER_SCRUTINY: {
        Application.Status.DEFICIENCY_RAISED,
        Application.Status.VERIFIED,
        Application.Status.REJECTED,
    },
    Application.Status.DEFICIENCY_RAISED: {Application.Status.UNDER_SCRUTINY},
    Application.Status.VERIFIED: {
        Application.Status.SHORTLISTED,
        Application.Status.SELECTED,
        Application.Status.WAITLISTED,
        Application.Status.REJECTED,
    },
    Application.Status.SHORTLISTED: {
        Application.Status.SELECTED,
        Application.Status.WAITLISTED,
        Application.Status.REJECTED,
    },
    Application.Status.WAITLISTED: {Application.Status.SELECTED, Application.Status.REJECTED},
    Application.Status.SELECTED: {Application.Status.FELLOWSHIP_ACTIVE},
    Application.Status.REJECTED: set(),
    Application.Status.FELLOWSHIP_ACTIVE: set(),
}


def generate_tracking_code(scheme_code: str) -> str:
    suffix = secrets.token_hex(3).upper()
    return f"MOTA-{scheme_code[:6].upper()}-{suffix}"


def transition_application_status(application: Application, new_status: str, actor, request=None) -> Application:
    """Enforces controlled state machine transitions and records every change in audit logs."""
    allowed = ALLOWED_TRANSITIONS.get(application.status, set())
    if new_status not in allowed:
        raise ValidationError(
            f"Invalid workflow transition from {application.status} to {new_status}."
        )
    old_status = application.status
    application.status = new_status
    application.save(update_fields=["status", "updated_at"])

    log_action(
        actor=actor,
        action="APPLICATION_STATUS_CHANGED",
        entity_type="Application",
        entity_id=str(application.id),
        details={"from": old_status, "to": new_status, "tracking_code": application.tracking_code},
        request=request,
    )
    return application


@transaction.atomic
def submit_application(application: Application, actor, request=None) -> Application:
    """Validates mandatory documents, locks the application, and triggers async eligibility screening."""
    if application.status != Application.Status.DRAFT:
        raise ValidationError("Only draft applications can be submitted.")

    mandatory_doc_ids = set(
        application.scheme.document_requirements.filter(is_mandatory=True).values_list("id", flat=True)
    )
    uploaded_doc_ids = set(
        application.documents.values_list("requirement_id", flat=True)
    )
    missing = mandatory_doc_ids - uploaded_doc_ids
    if missing:
        raise ValidationError("All mandatory scheme documents must be uploaded before submission.")

    application.submitted_at = timezone.now()
    application.save(update_fields=["submitted_at"])
    transition_application_status(application, Application.Status.SUBMITTED, actor=actor, request=request)

    send_notification(
        user=application.student.user,
        title="Application Submitted",
        message=f"Your application {application.tracking_code} has been submitted for screening.",
    )
    transaction.on_commit(lambda: run_eligibility_assessment_task.delay(str(application.id)))
    return application




def send_application_report_email(application):
    user = application.student.user
    recipient_email = user.email
    scheme = application.scheme

    documents = ApplicationDocument.objects.filter(application=application).select_related("requirement")

    def get_doc_name(doc):
        req = getattr(doc, "requirement", None)
        return (
            getattr(req, "document_name", None)
            or getattr(req, "name", None)
            or getattr(req, "label", None)
            or getattr(req, "doc_code", None)
            or getattr(doc, "original_filename", None)
            or "Document"
        )

    def get_doc_status(doc):
        return (
            getattr(doc, "verification_status", None)
            or getattr(doc, "status", None)
            or "UPLOADED"
        )

    # Format scheme-specific form data cleanly
    form_data = application.scheme_specific_data or {}
    form_lines_text = (
        "\n".join(
            f"  - {k.replace('_', ' ').title()}: {v}"
            for k, v in form_data.items()
            if v not in (None, "")
        )
        or "  - No additional form fields provided."
    )
    form_rows_html = (
        "".join(
            f"<tr><td style='padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;'>{escape(str(k).replace('_', ' ').title())}</td>"
            f"<td style='padding:6px 10px;border:1px solid #e2e8f0;'>{escape(str(v))}</td></tr>"
            for k, v in form_data.items()
            if v not in (None, "")
        )
        or "<tr><td colspan='2' style='padding:6px 10px;border:1px solid #e2e8f0;color:#64748b;'>No additional form fields provided.</td></tr>"
    )

    # Format uploaded documents
    doc_lines_text = (
        "\n".join(f"  - {get_doc_name(d)}: {get_doc_status(d)}" for d in documents)
        or "  - No documents uploaded yet."
    )
    doc_rows_html = (
        "".join(
            f"<tr><td style='padding:6px 10px;border:1px solid #e2e8f0;'>{escape(str(get_doc_name(d)))}</td>"
            f"<td style='padding:6px 10px;border:1px solid #e2e8f0;'>{escape(str(get_doc_status(d)))}</td></tr>"
            for d in documents
        )
        or "<tr><td colspan='2' style='padding:6px 10px;border:1px solid #e2e8f0;color:#64748b;'>No documents uploaded yet.</td></tr>"
    )

    tracking_code = application.tracking_code or str(application.id)
    subject = f"Application Report: {tracking_code} ({scheme.code})"
    submitted_str = (
        application.submitted_at.strftime("%d %b %Y, %I:%M %p")
        if application.submitted_at
        else "Not submitted yet (Draft)"
    )

    text_body = f"""Hello {user.full_name},

Here is the summary report for your scholarship/fellowship application.

Tracking Code : {tracking_code}
Scheme        : {scheme.name} ({scheme.code})
Status        : {application.status}
Submitted At  : {submitted_str}
Student Email : {recipient_email}

Application Details:
{form_lines_text}

Uploaded Documents:
{doc_lines_text}

Note: Any automated AI/OCR checks shown on the portal are advisory only. Final verification and selection decisions are made by authorized human officials.
"""

    html_body = f"""
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1e293b;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
      <div style="background:#0f2942;color:#ffffff;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;">Scholarship Application Report</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#cbd5e1;">Tracking Code: {escape(tracking_code)}</p>
      </div>
      <div style="padding:20px 24px;">
        <p style="margin-top:0;">Hello <strong>{escape(user.full_name)}</strong>,</p>
        <p>Here is the current summary of your application registered under <strong>{escape(recipient_email)}</strong>.</p>

        <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;width:40%;">Scheme</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">{escape(scheme.name)} ({escape(scheme.code)})</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;">Status</td><td style="padding:6px 10px;border:1px solid #e2e8f0;"><strong>{escape(str(application.status))}</strong></td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;">Submitted At</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">{escape(submitted_str)}</td></tr>
        </table>

        <h3 style="font-size:14px;color:#0f2942;margin:20px 0 8px;">Submitted Form Details</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">{form_rows_html}</table>

        <h3 style="font-size:14px;color:#0f2942;margin:20px 0 8px;">Uploaded Documents</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="padding:6px 10px;border:1px solid #e2e8f0;text-align:left;">Document</th>
              <th style="padding:6px 10px;border:1px solid #e2e8f0;text-align:left;">Status</th>
            </tr>
          </thead>
          <tbody>{doc_rows_html}</tbody>
        </table>

        <p style="margin-top:20px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
          Note: Automated AI/OCR findings on the portal are advisory only. Final verification and selection decisions remain with authorized human officials.
        </p>
      </div>
    </div>
    """

    email = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient_email],
    )
    email.attach_alternative(html_body, "text/html")
    email.send(fail_silently=False)

    return recipient_email