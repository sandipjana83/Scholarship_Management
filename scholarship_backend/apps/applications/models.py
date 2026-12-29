from django.db import models
from apps.schemes.models import ScholarshipScheme
from apps.students.models import StudentProfile
from core.models import TimeStampedUUIDModel


class Application(TimeStampedUUIDModel):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        SUBMITTED = "SUBMITTED", "Submitted"
        AI_SCREENED = "AI_SCREENED", "AI Screened (Advisory)"
        UNDER_SCRUTINY = "UNDER_SCRUTINY", "Under Officer Scrutiny"
        DEFICIENCY_RAISED = "DEFICIENCY_RAISED", "Deficiency Raised"
        VERIFIED = "VERIFIED", "Verified by Officer"
        SHORTLISTED = "SHORTLISTED", "Shortlisted"
        SELECTED = "SELECTED", "Selected"
        WAITLISTED = "WAITLISTED", "Waitlisted"
        REJECTED = "REJECTED", "Rejected"
        FELLOWSHIP_ACTIVE = "FELLOWSHIP_ACTIVE", "Fellowship Active"

    tracking_code = models.CharField(max_length=32, unique=True, db_index=True)
    student = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name="applications",
    )
    scheme = models.ForeignKey(
        ScholarshipScheme,
        on_delete=models.PROTECT,
        related_name="applications",
    )
    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    scheme_specific_data = models.JSONField(default=dict, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "applications"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "scheme"],
                name="unique_student_application_per_scheme",
            )
        ]

    def __str__(self):
        return f"{self.tracking_code} ({self.status})"
