from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.applications.models import Application
from apps.applications.services import transition_application_status
from apps.audit_logs.services import log_action
from apps.notifications.services import send_notification
from .models import FellowshipRecord


@transaction.atomic
def activate_fellowship(application: Application, actor, data: dict, request=None) -> FellowshipRecord:
    if application.status != Application.Status.SELECTED:
        raise ValidationError("Only SELECTED applications can be activated as fellowships.")

    record = FellowshipRecord.objects.create(application=application, **data)
    transition_application_status(application, Application.Status.FELLOWSHIP_ACTIVE, actor=actor, request=request)

    send_notification(
        user=application.student.user,
        title="Fellowship Activated",
        message=f"Your fellowship for {application.tracking_code} is now active.",
    )
    log_action(
        actor=actor,
        action="FELLOWSHIP_ACTIVATED",
        entity_type="FellowshipRecord",
        entity_id=str(record.id),
        details={"institution_name": record.institution_name},
        request=request,
    )
    return record
