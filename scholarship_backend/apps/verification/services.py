from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.applications.models import Application
from apps.applications.services import transition_application_status
from apps.audit_logs.services import log_action
from apps.documents.services import upload_application_document
from apps.documents.tasks import process_document_ocr_task
from apps.notifications.services import send_notification
from .models import Deficiency, DocumentVerification
from datetime import timedelta
import threading
from django.utils import timezone
from django.db.models import Q
from apps.documents.models import ApplicationDocument


@transaction.atomic
def record_document_verification(document, officer, decision: str, remarks: str = "", request=None):
    """Records an authorized officer's verification decision, updates application status, and logs audit."""
    verification = DocumentVerification.objects.create(
        document=document,
        officer=officer,
        decision=decision,
        remarks=remarks,
    )
    log_action(
        actor=officer,
        action="DOCUMENT_VERIFIED",
        entity_type="ApplicationDocument",
        entity_id=str(document.id),
        details={"decision": decision, "remarks": remarks},
        request=request,
    )

    application = document.application

    if decision == DocumentVerification.Decision.DEFICIENT:
        already_open = Deficiency.objects.filter(
            application=application,
            document=document,
            status=Deficiency.Status.OPEN,
        ).exists()
        if not already_open:
            doc_label = getattr(getattr(document, "requirement", None), "label", document.original_filename)
            reason = remarks.strip() or f"Please re-upload a clear, valid copy of {doc_label}."
            raise_deficiency(
                application=application,
                officer=officer,
                reason=reason,
                document=document,
                due_date=timezone.localdate() + timedelta(days=7),
                request=request,
            )
        return verification

    # Move SUBMITTED / AI_SCREENED into UNDER_SCRUTINY as soon as an officer reviews a document
    if application.status in (Application.Status.SUBMITTED, Application.Status.AI_SCREENED):
        transition_application_status(
            application, Application.Status.UNDER_SCRUTINY, actor=officer, request=request
        )

    if decision == DocumentVerification.Decision.VERIFIED:
        # Resolve any open/resubmitted deficiency linked to this document
        resolved_status = getattr(Deficiency.Status, "RESOLVED", "RESOLVED")
        Deficiency.objects.filter(
            application=application,
            status__in=[Deficiency.Status.OPEN, Deficiency.Status.RESUBMITTED],
        ).filter(
            Q(document=document) | Q(resubmitted_document=document)
        ).update(status=resolved_status)

        # Check if all latest documents on this application are now VERIFIED
        latest_docs = list(ApplicationDocument.objects.filter(application=application, is_latest=True))
        order_field = "verified_at" if hasattr(DocumentVerification, "verified_at") else "created_at"

        all_verified = bool(latest_docs) and all(
            getattr(doc.verifications.order_by(f"-{order_field}").first(), "decision", None)
            == DocumentVerification.Decision.VERIFIED
            for doc in latest_docs
        )
        has_open_deficiencies = application.deficiencies.filter(status=Deficiency.Status.OPEN).exists()

        if all_verified and not has_open_deficiencies:
            if application.status == Application.Status.DEFICIENCY_RAISED:
                transition_application_status(
                    application, Application.Status.UNDER_SCRUTINY, actor=officer, request=request
                )
            if application.status == Application.Status.UNDER_SCRUTINY:
                transition_application_status(
                    application, Application.Status.VERIFIED, actor=officer, request=request
                )
                send_notification(
                    user=application.student.user,
                    title="Application Verified",
                    message=f"All documents for {application.tracking_code} have been verified by the officer.",
                )

    return verification


@transaction.atomic
def raise_deficiency(application: Application, officer, reason: str, document=None, due_date=None, request=None):
    """Allows an officer to request missing or corrected documents and notifies the student."""
    if application.status in (Application.Status.SUBMITTED, Application.Status.AI_SCREENED):
        transition_application_status(application, Application.Status.UNDER_SCRUTINY, actor=officer, request=request)

    if application.status != Application.Status.DEFICIENCY_RAISED:
        transition_application_status(application, Application.Status.DEFICIENCY_RAISED, actor=officer, request=request)

    deficiency = Deficiency.objects.create(
        application=application,
        document=document,
        raised_by=officer,
        reason=reason,
        due_date=due_date,
    )
    send_notification(
        user=application.student.user,
        title="Action Required: Document Deficiency Raised",
        message=f"Deficiency raised on {application.tracking_code}: {reason}",
    )
    log_action(
        actor=officer,
        action="DEFICIENCY_RAISED",
        entity_type="Deficiency",
        entity_id=str(deficiency.id),
        details={"application_id": str(application.id), "reason": reason},
        request=request,
    )
    return deficiency


@transaction.atomic
def resubmit_deficient_document(deficiency: Deficiency, student_user, uploaded_file, request=None):
    """Lets a student re-upload a corrected document for an open deficiency and returns app to scrutiny."""
    if deficiency.status != Deficiency.Status.OPEN:
        raise ValidationError("Only open deficiencies can be resubmitted.")
    if not deficiency.document:
        raise ValidationError("No document requirement linked to this deficiency.")

    application = deficiency.application
    new_doc = upload_application_document(application, deficiency.document.requirement, uploaded_file)

    deficiency.resubmitted_document = new_doc
    deficiency.status = Deficiency.Status.RESUBMITTED
    deficiency.save(update_fields=["resubmitted_document", "status", "updated_at"])

    has_other_open = application.deficiencies.filter(status=Deficiency.Status.OPEN).exists()
    if not has_other_open and application.status == Application.Status.DEFICIENCY_RAISED:
        transition_application_status(
            application, Application.Status.UNDER_SCRUTINY, actor=student_user, request=request
        )

    transaction.on_commit(lambda: threading.Thread(target=process_document_ocr_task, 
    args=(str(new_doc.id),), daemon=True).start())
    
    return deficiency


@transaction.atomic
def finalize_application_scrutiny(application: Application, officer, decision: str, request=None):
    """Officer marks an application VERIFIED or REJECTED after reviewing documents and AI findings."""
    if application.status in (Application.Status.SUBMITTED, Application.Status.AI_SCREENED):
        transition_application_status(application, Application.Status.UNDER_SCRUTINY, actor=officer, request=request)

    if decision not in (Application.Status.VERIFIED, Application.Status.REJECTED):
        raise ValidationError("Scrutiny decision must be VERIFIED or REJECTED.")

    updated = transition_application_status(application, decision, actor=officer, request=request)
    send_notification(
        user=application.student.user,
        title=f"Application {decision.title()}",
        message=f"Your application {application.tracking_code} has been marked {decision} by the verification officer.",
    )
    return updated
