from django.conf import settings
from django.db import models

from apps.applications.models import Application
from apps.documents.models import ApplicationDocument
from core.models import TimeStampedUUIDModel


class DocumentVerification(TimeStampedUUIDModel):
    class Decision(models.TextChoices):
        VERIFIED = "VERIFIED", "Verified"
        DEFICIENT = "DEFICIENT", "Deficient"
        REJECTED = "REJECTED", "Rejected"

    document = models.ForeignKey(
        ApplicationDocument,
        on_delete=models.CASCADE,
        related_name="verifications",
    )
    officer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="document_verifications",
    )
    decision = models.CharField(max_length=20, choices=Decision.choices)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = "document_verifications"
        ordering = ["-created_at"]


class Deficiency(TimeStampedUUIDModel):
    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        RESUBMITTED = "RESUBMITTED", "Resubmitted by Student"
        RESOLVED = "RESOLVED", "Resolved by Officer"

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="deficiencies",
    )
    document = models.ForeignKey(
        ApplicationDocument,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="deficiencies",
    )
    raised_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="raised_deficiencies",
    )
    reason = models.TextField()
    ai_explanation_draft = models.TextField(blank=True)
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    resubmitted_document = models.ForeignKey(
        ApplicationDocument,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resolved_deficiencies",
    )

    class Meta:
        db_table = "deficiencies"
        ordering = ["-created_at"]
