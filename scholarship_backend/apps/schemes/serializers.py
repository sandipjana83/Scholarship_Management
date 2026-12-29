from rest_framework import serializers
from .models import EligibilityRule, ScholarshipScheme, SchemeDocumentRequirement


class SchemeDocumentRequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchemeDocumentRequirement
        fields = ("id", "doc_code", "label", "description", "is_mandatory", "expected_ocr_fields")


class EligibilityRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = EligibilityRule
        fields = (
            "id",
            "rule_name",
            "field_key",
            "operator",
            "expected_value",
            "is_mandatory",
            "is_demo_rule",
        )


class ScholarshipSchemeSerializer(serializers.ModelSerializer):
    document_requirements = SchemeDocumentRequirementSerializer(many=True, read_only=True)
    eligibility_rules = EligibilityRuleSerializer(many=True, read_only=True)

    class Meta:
        model = ScholarshipScheme
        fields = (
            "id",
            "code",
            "name",
            "academic_year",
            "description",
            "application_start_date",
            "application_deadline",
            "total_slots",
            "is_active",
            "is_demo_config",
            "workflow_config",
            "document_requirements",
            "eligibility_rules",
            "created_at",
        )
        read_only_fields = ("id", "created_at")
