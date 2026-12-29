from django.conf import settings
from django.db import models
from apps.applications.models import Application
from core.models import TimeStampedUUIDModel


class SelectionRecord(TimeStampedUUIDModel):
    class Outcome(models.TextChoices):
        SHORTLISTED = "SHORTLISTED", "Shortlisted"
        SELECTED = "SELECTED", "Selected"
        WAITLISTED = "WAITLISTED", "Waitlisted"
        REJECTED = "REJECTED", "Rejected"

    application = models.OneToOneField(
        Application,
        on_delete=models.CASCADE,
        related_name="selection_record",
    )
    committee_member = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="selection_decisions",
    )
    merit_score = models.DecimalField(max_digits=6, decimal_places=2)
    merit_rank = models.PositiveIntegerField(null=True, blank=True)
    outcome = models.CharField(max_length=20, choices=Outcome.choices)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = "selection_records"
        ordering = ["-merit_score"]
