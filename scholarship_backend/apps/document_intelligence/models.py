"""Step 8: Database Integration for AI Document Intelligence Results."""

from django.conf import settings
from django.db import models
from core.models import TimeStampedUUIDModel


class DocumentIntelligenceReport(TimeStampedUUIDModel):
    """Stores advisory OCR extraction and officer review status for an uploaded document."""

    class ProcessingStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        SUCCESS = "success", "Success"
        LOW_CONFIDENCE = "low_confidence", "Low Confidence"
        FAILED = "failed", "Failed"

    class ReviewStatus(models.TextChoices):
        MANUAL_REVIEW_REQUIRED = "manual_review_required", "Manual Review Required"
        READY_FOR_OFFICER = "ready_for_officer_verification", "Ready for Officer Verification"
        RESUBMISSION_RECOMMENDED = "resubmission_recommended", "Resubmission Recommended"
        APPROVED = "approved", "Approved by Officer"
        REJECTED = "rejected", "Rejected by Officer"
        RESUBMISSION_REQUESTED = "resubmission_requested", "Resubmission Requested by Officer"

    document = models.OneToOneField(
        "documents.ApplicationDocument",
        on_delete=models.CASCADE,
        related_name="intelligence_report",
    )
    detected_document_type = models.CharField(max_length=100, blank=True, default="")
    ocr_engine = models.CharField(max_length=30, default="tesseract")
    processing_status = models.CharField(
        max_length=30, choices=ProcessingStatus.choices, default=ProcessingStatus.PENDING
    )
    ocr_confidence = models.FloatField(default=0.0)
    extracted_text = models.TextField(blank=True, default="")
    extracted_fields = models.JSONField(default=dict, blank=True)
    potential_issues = models.JSONField(default=list, blank=True)
    review_status = models.CharField(
        max_length=40,
        choices=ReviewStatus.choices,
        default=ReviewStatus.MANUAL_REVIEW_REQUIRED,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="reviewed_intelligence_reports",
    )
    officer_remarks = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "document_intelligence_reports"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.detected_document_type} ({self.review_status})"
