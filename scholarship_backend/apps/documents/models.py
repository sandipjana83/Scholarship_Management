import os
from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models

from apps.applications.models import Application
from apps.schemes.models import SchemeDocumentRequirement
from core.models import TimeStampedUUIDModel

private_storage = FileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)


def document_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    return f"applications/{instance.application_id}/{instance.requirement.doc_code}_v{instance.version}{ext}"


class ApplicationDocument(TimeStampedUUIDModel):
    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="documents",
    )
    requirement = models.ForeignKey(
        SchemeDocumentRequirement,
        on_delete=models.PROTECT,
        related_name="uploaded_documents",
    )
    file = models.FileField(upload_to=document_upload_path, storage=private_storage)
    original_filename = models.CharField(max_length=255)
    file_size_bytes = models.PositiveIntegerField()
    sha256_hash = models.CharField(max_length=64, db_index=True)
    version = models.PositiveIntegerField(default=1)
    is_latest = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "application_documents"
        ordering = ["-version", "-created_at"]

    def __str__(self):
        return f"{self.application.tracking_code} - {self.requirement.doc_code} v{self.version}"


class OCRResult(TimeStampedUUIDModel):
    class ProcessingStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        COMPLETED = "COMPLETED", "Completed"
        FAILED = "FAILED", "Failed"

    document = models.OneToOneField(
        ApplicationDocument,
        on_delete=models.CASCADE,
        related_name="ocr_result",
    )
    status = models.CharField(
        max_length=20,
        choices=ProcessingStatus.choices,
        default=ProcessingStatus.PENDING,
    )
    ocr_engine = models.CharField(max_length=40, default="tesseract")
    detected_document_type = models.CharField(max_length=100, blank=True)
    raw_text = models.TextField(blank=True)
    extracted_fields = models.JSONField(default=dict, blank=True)
    missing_fields = models.JSONField(default=list, blank=True)
    inconsistencies = models.JSONField(default=list, blank=True)
    confidence_score = models.FloatField(default=0.0)
    # Explicit governance flag: AI findings are advisory only
    advisory_notice = models.CharField(
        max_length=255,
        default="AI-generated recommendation only. Authorized officer verification is mandatory.",
    )

    class Meta:
        db_table = "ocr_results"
