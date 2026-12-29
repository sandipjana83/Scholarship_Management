import uuid
from django.conf import settings
from django.db import models
from core.models import TimeStampedUUIDModel


class LogicOperator(models.TextChoices):
    AND = "AND", "All conditions must match (AND)"
    OR = "OR", "At least one condition must match (OR)"


class RuleType(models.TextChoices):
    EQUALITY = "EQUALITY", "Equality / Set Membership"
    NUMERIC = "NUMERIC", "Numerical Comparison"
    DATE = "DATE", "Date Comparison"
    DOCUMENT = "DOCUMENT", "Document Availability / Verification"


class RuleOperator(models.TextChoices):
    EQ = "EQ", "Equals (=)"
    NEQ = "NEQ", "Not Equals (!=)"
    IN = "IN", "In Allowed List"
    NOT_IN = "NOT_IN", "Not In Excluded List"
    CONTAINS = "CONTAINS", "Contains Substring"
    GT = "GT", "Greater Than (>)"
    LT = "LT", "Less Than (<)"
    GTE = "GTE", "Greater Than or Equal (>=)"
    LTE = "LTE", "Less Than or Equal (<=)"
    BETWEEN = "BETWEEN", "Numeric Between [min, max]"
    DATE_EQ = "DATE_EQ", "Date Equals"
    DATE_BEFORE = "DATE_BEFORE", "Date Before (<)"
    DATE_AFTER = "DATE_AFTER", "Date After (>)"
    DATE_ON_OR_BEFORE = "DATE_ON_OR_BEFORE", "Date On or Before (<=)"
    DATE_ON_OR_AFTER = "DATE_ON_OR_AFTER", "Date On or After (>=)"
    DATE_BETWEEN = "DATE_BETWEEN", "Date Between [start, end]"
    DOC_EXISTS = "DOC_EXISTS", "Document Uploaded"
    DOC_VERIFIED = "DOC_VERIFIED", "Document Verified by Official"
    DOC_ANY_EXISTS = "DOC_ANY_EXISTS", "Any One of Listed Documents Uploaded"


class EligibilityRuleSet(TimeStampedUUIDModel):
    scheme = models.ForeignKey(
        "schemes.ScholarshipScheme",
        on_delete=models.CASCADE,
        related_name="eligibility_rule_sets",
    )
    name = models.CharField(max_length=160)
    version = models.PositiveIntegerField(default=1)
    description = models.TextField(blank=True, default="")
    logic_operator = models.CharField(
        max_length=8,
        choices=LogicOperator.choices,
        default=LogicOperator.AND,
    )
    is_active = models.BooleanField(default=True)
    is_demonstration_data = models.BooleanField(
        default=True,
        help_text="Flag indicating illustrative/demonstration rules rather than official MoTA criteria.",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_rule_sets",
    )

    class Meta:
        db_table = "eligibility_rule_sets"
        ordering = ["-version", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["scheme", "version"],
                name="uq_eligibility_ruleset_scheme_version",
            )
        ]

    def __str__(self):
        return f"{self.scheme.code} - {self.name} (v{self.version})"


class EligibilityRuleGroup(TimeStampedUUIDModel):
    rule_set = models.ForeignKey(
        EligibilityRuleSet,
        on_delete=models.CASCADE,
        related_name="groups",
    )
    parent_group = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="child_groups",
    )
    code = models.CharField(max_length=64)
    name = models.CharField(max_length=160)
    logic_operator = models.CharField(
        max_length=8,
        choices=LogicOperator.choices,
        default=LogicOperator.AND,
    )
    is_mandatory = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "eligibility_rule_groups"
        ordering = ["display_order", "created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["rule_set", "code"],
                name="uq_eligibility_group_ruleset_code",
            )
        ]

    def __str__(self):
        return f"{self.code} ({self.logic_operator})"


class EligibilityRule(TimeStampedUUIDModel):
    rule_set = models.ForeignKey(
        EligibilityRuleSet,
        on_delete=models.CASCADE,
        related_name="rules",
    )
    group = models.ForeignKey(
        EligibilityRuleGroup,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="rules",
    )
    code = models.CharField(max_length=64)
    name = models.CharField(max_length=160)
    description = models.TextField(blank=True, default="")
    rule_type = models.CharField(max_length=20, choices=RuleType.choices)
    field_path = models.CharField(max_length=160, blank=True, default="")
    operator = models.CharField(max_length=24, choices=RuleOperator.choices)
    expected_value = models.JSONField(null=True, blank=True)
    is_mandatory = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    is_demonstration_data = models.BooleanField(default=True)

    class Meta:
        db_table = "eligibility_engine_rules"
        ordering = ["display_order", "created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["rule_set", "code"],
                name="uq_eligibility_rule_ruleset_code",
            )
        ]

    def __str__(self):
        return f"{self.code}: {self.name}"


class EligibilityAssessment(TimeStampedUUIDModel):
    class Recommendation(models.TextChoices):
        LIKELY_ELIGIBLE = "LIKELY_ELIGIBLE", "Likely Eligible (Advisory)"
        NEEDS_REVIEW = "NEEDS_REVIEW", "Needs Officer Review"
        LIKELY_INELIGIBLE = "LIKELY_INELIGIBLE", "Likely Ineligible (Advisory)"

    class AssessmentStatus(models.TextChoices):
        COMPLETED = "completed", "Completed"
        INCONCLUSIVE = "inconclusive", "Inconclusive"

    class OverallResult(models.TextChoices):
        ELIGIBLE_ADVISORY = "eligible_advisory", "Eligible (Advisory)"
        REQUIRES_REVIEW = "requires_review", "Requires Human Review"
        INCONCLUSIVE = "inconclusive", "Inconclusive (Incomplete Data)"

    application = models.ForeignKey(
        "applications.Application",
        on_delete=models.CASCADE,
        related_name="eligibility_assessments",
    )
    rule_set = models.ForeignKey(
        EligibilityRuleSet,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assessments",
    )
    rule_set_version = models.PositiveIntegerField(default=1)
    assessment_version = models.PositiveIntegerField(default=1)
    assessment_status = models.CharField(
        max_length=20,
        choices=AssessmentStatus.choices,
        default=AssessmentStatus.INCONCLUSIVE,
    )
    overall_result = models.CharField(
        max_length=32,
        choices=OverallResult.choices,
        default=OverallResult.INCONCLUSIVE,
    )
    # Kept for backward compatibility with existing views/analytics
    rule_results = models.JSONField(default=list)
    recommendation = models.CharField(
        max_length=30,
        choices=Recommendation.choices,
        default=Recommendation.NEEDS_REVIEW,
    )
    summary = models.TextField(blank=True, default="")
    advisory_notice = models.TextField(blank=True, default="")
    conditions_snapshot = models.JSONField(default=list)
    group_results_snapshot = models.JSONField(default=list)
    assessed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="triggered_eligibility_assessments",
    )

    class Meta:
        db_table = "eligibility_assessments"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["application", "-created_at"]),
            models.Index(fields=["overall_result"]),
        ]

    def __str__(self):
        return f"Assessment v{self.assessment_version} for {self.application_id} ({self.overall_result})"


class EligibilityConditionResult(TimeStampedUUIDModel):
    class ConditionStatus(models.TextChoices):
        PASSED = "passed", "Passed"
        FAILED = "failed", "Failed"
        INCONCLUSIVE = "inconclusive", "Inconclusive"

    assessment = models.ForeignKey(
        EligibilityAssessment,
        on_delete=models.CASCADE,
        related_name="condition_results",
    )
    rule = models.ForeignKey(
        EligibilityRule,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="condition_results",
    )
    rule_code = models.CharField(max_length=64)
    rule_name = models.CharField(max_length=160)
    status = models.CharField(max_length=16, choices=ConditionStatus.choices)
    actual_value = models.JSONField(null=True, blank=True)
    expected_value = models.JSONField(null=True, blank=True)
    explanation = models.TextField()

    class Meta:
        db_table = "eligibility_condition_results"
        ordering = ["created_at"]