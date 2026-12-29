from django.db import models
from apps.applications.models import Application
from core.models import TimeStampedUUIDModel


class FellowshipRecord(TimeStampedUUIDModel):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        ON_HOLD = "ON_HOLD", "On Hold"
        COMPLETED = "COMPLETED", "Completed"
        TERMINATED = "TERMINATED", "Terminated"

    application = models.OneToOneField(
        Application,
        on_delete=models.CASCADE,
        related_name="fellowship_record",
    )
    institution_name = models.CharField(max_length=255)
    start_date = models.DateField()
    expected_end_date = models.DateField()
    monthly_stipend_inr = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    progress_reports = models.JSONField(default=list, blank=True)
    disbursement_history = models.JSONField(default=list, blank=True)

    class Meta:
        db_table = "fellowship_records"
        ordering = ["-created_at"]
