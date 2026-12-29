from django.db import models
from core.models import TimeStampedUUIDModel


class ScholarshipScheme(TimeStampedUUIDModel):
    code = models.CharField(max_length=30, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    academic_year = models.CharField(max_length=20)
    description = models.TextField()
    application_start_date = models.DateField()
    application_deadline = models.DateField()
    total_slots = models.PositiveIntegerField(default=100)
    is_active = models.BooleanField(default=True, db_index=True)
    # Explicitly marks sample rules used during development vs official MoTA rules
    is_demo_config = models.BooleanField(default=True)
    workflow_config = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "scholarship_schemes"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code} ({self.academic_year})"


class SchemeDocumentRequirement(TimeStampedUUIDModel):
    scheme = models.ForeignKey(
        ScholarshipScheme,
        on_delete=models.CASCADE,
        related_name="document_requirements",
    )
    doc_code = models.CharField(max_length=50)
    label = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    is_mandatory = models.BooleanField(default=True)
    expected_ocr_fields = models.JSONField(default=list, blank=True)

    class Meta:
        db_table = "scheme_document_requirements"
        unique_together = ("scheme", "doc_code")

    def __str__(self):
        return f"{self.scheme.code} - {self.doc_code}"


class EligibilityRule(TimeStampedUUIDModel):
    class Operator(models.TextChoices):
        EQ = "eq", "Equals"
        NEQ = "neq", "Not Equals"
        GTE = "gte", "Greater Than or Equal"
        LTE = "lte", "Less Than or Equal"
        IN = "in", "In List"

    scheme = models.ForeignKey(
        ScholarshipScheme,
        on_delete=models.CASCADE,
        related_name="eligibility_rules",
    )
    rule_name = models.CharField(max_length=150)
    field_key = models.CharField(max_length=100)
    operator = models.CharField(max_length=10, choices=Operator.choices)
    expected_value = models.JSONField()
    is_mandatory = models.BooleanField(default=True)
    is_demo_rule = models.BooleanField(default=True)

    class Meta:
        db_table = "eligibility_rules"

    def __str__(self):
        return f"{self.scheme.code}: {self.field_key} {self.operator} {self.expected_value}"
