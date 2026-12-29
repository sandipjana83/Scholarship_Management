from datetime import date
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.applications.models import Application
from apps.schemes.models import ScholarshipScheme
from apps.students.models import StudentProfile
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape
from apps.documents.models import ApplicationDocument

User = get_user_model()


class ApplicationAccessIsolationTests(APITestCase):
    def setUp(self):
        self.s1 = User.objects.create_user(email="a@example.com", full_name="Student A", password="StrongPassword@123")
        self.s2 = User.objects.create_user(email="b@example.com", full_name="Student B", password="StrongPassword@123")
        self.p1 = StudentProfile.objects.create(
            user=self.s1, date_of_birth=date(2000, 1, 1), gender="F", tribe_name="Santhal",
            domicile_state="West Bengal", district="Purulia", address="Addr",
            annual_family_income_inr="200000", highest_qualification="MA", qualifying_percentage="75.00"
        )
        self.scheme = ScholarshipScheme.objects.create(
            code="NFST-TEST", name="NFST Test", academic_year="2026-27", description="Demo",
            application_start_date=date(2026, 1, 1), application_deadline=date(2026, 12, 31)
        )
        self.app = Application.objects.create(tracking_code="MOTA-NFST-001", student=self.p1, scheme=self.scheme)

    def test_student_cannot_view_another_students_application(self):
        self.client.force_authenticate(user=self.s2)
        resp = self.client.get(f"/api/v1/applications/{self.app.id}/")
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)



def send_application_report_email(application):
    user = application.student.user
    recipient_email = user.email
    scheme = application.scheme

    documents = ApplicationDocument.objects.filter(application=application).select_related("requirement")

    # Format scheme-specific form data cleanly
    form_data = application.scheme_specific_data or {}
    form_lines_text = (
        "\n".join(f"  - {k.replace('_', ' ').title()}: {v}" for k, v in form_data.items() if v not in (None, ""))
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
        "\n".join(
            f"  - {d.requirement.document_name}: {d.verification_status}"
            for d in documents
        )
        or "  - No documents uploaded yet."
    )
    doc_rows_html = (
        "".join(
            f"<tr><td style='padding:6px 10px;border:1px solid #e2e8f0;'>{escape(str(d.requirement.document_name))}</td>"
            f"<td style='padding:6px 10px;border:1px solid #e2e8f0;'>{escape(str(d.verification_status))}</td></tr>"
            for d in documents
        )
        or "<tr><td colspan='2' style='padding:6px 10px;border:1px solid #e2e8f0;color:#64748b;'>No documents uploaded yet.</td></tr>"
    )

    tracking_code = application.tracking_code or str(application.id)
    subject = f"Application Report: {tracking_code} ({scheme.code})"
    submitted_str = application.submitted_at.strftime("%d %b %Y, %I:%M %p") if application.submitted_at else "Not submitted yet (Draft)"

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