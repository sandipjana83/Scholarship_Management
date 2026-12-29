from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.applications.models import Application
from apps.applications.services import transition_application_status
from apps.audit_logs.services import log_action
from apps.notifications.services import send_notification
from .models import SelectionRecord


@transaction.atomic
def record_selection_decision(application: Application, committee_member, merit_score, outcome: str, remarks="", request=None):
    """Only verified/shortlisted/waitlisted applications can receive a committee selection outcome."""
    if application.status not in (
        Application.Status.VERIFIED,
        Application.Status.SHORTLISTED,
        Application.Status.WAITLISTED,
    ):
        raise ValidationError("Application must be VERIFIED by an officer before committee selection.")

    record, _ = SelectionRecord.objects.update_or_create(
        application=application,
        defaults={
            "committee_member": committee_member,
            "merit_score": merit_score,
            "outcome": outcome,
            "remarks": remarks,
        },
    )
    transition_application_status(application, outcome, actor=committee_member, request=request)

    send_notification(
        user=application.student.user,
        title=f"Selection Result: {outcome.title()}",
        message=f"Selection Committee has updated {application.tracking_code} to {outcome}.",
    )
    log_action(
        actor=committee_member,
        action="SELECTION_DECISION_RECORDED",
        entity_type="SelectionRecord",
        entity_id=str(record.id),
        details={"application_id": str(application.id), "outcome": outcome, "merit_score": str(merit_score)},
        request=request,
    )
    return record
