from rest_framework import serializers

from .models import (
    EligibilityAssessment,
    EligibilityConditionResult,
    EligibilityRule,
    EligibilityRuleGroup,
    EligibilityRuleSet,
)


class EligibilityRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = EligibilityRule
        fields = (
            "id",
            "rule_set",
            "group",
            "code",
            "name",
            "description",
            "rule_type",
            "field_path",
            "operator",
            "expected_value",
            "is_mandatory",
            "is_active",
            "display_order",
            "is_demonstration_data",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        operator = attrs.get("operator", getattr(self.instance, "operator", None))
        expected = attrs.get("expected_value", getattr(self.instance, "expected_value", None))
        field_path = attrs.get("field_path", getattr(self.instance, "field_path", ""))

        if operator in {"BETWEEN", "DATE_BETWEEN"}:
            if not isinstance(expected, list) or len(expected) != 2:
                raise serializers.ValidationError(
                    {"expected_value": f"Operator '{operator}' requires a 2-item list [min, max]."}
                )

        if operator not in {"DOC_EXISTS", "DOC_VERIFIED", "DOC_ANY_EXISTS"} and not field_path:
            raise serializers.ValidationError(
                {"field_path": "field_path is required for non-document rules (e.g., student.category)."}
            )
        return attrs


class EligibilityRuleGroupSerializer(serializers.ModelSerializer):
    rules = EligibilityRuleSerializer(many=True, read_only=True)

    class Meta:
        model = EligibilityRuleGroup
        fields = (
            "id",
            "rule_set",
            "parent_group",
            "code",
            "name",
            "logic_operator",
            "is_mandatory",
            "is_active",
            "display_order",
            "rules",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class EligibilityRuleSetSerializer(serializers.ModelSerializer):
    scheme_code = serializers.CharField(source="scheme.code", read_only=True)
    scheme_name = serializers.CharField(source="scheme.name", read_only=True)
    groups = EligibilityRuleGroupSerializer(many=True, read_only=True)
    rules = EligibilityRuleSerializer(many=True, read_only=True)

    class Meta:
        model = EligibilityRuleSet
        fields = (
            "id",
            "scheme",
            "scheme_code",
            "scheme_name",
            "name",
            "version",
            "description",
            "logic_operator",
            "is_active",
            "is_demonstration_data",
            "created_by",
            "groups",
            "rules",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")


class EligibilityConditionResultSerializer(serializers.ModelSerializer):
    rule = serializers.CharField(source="rule_name", read_only=True)

    class Meta:
        model = EligibilityConditionResult
        fields = (
            "id",
            "rule_code",
            "rule",
            "status",
            "actual_value",
            "expected_value",
            "explanation",
        )


class EligibilityAssessmentSerializer(serializers.ModelSerializer):
    application_id = serializers.UUIDField(source="application.id", read_only=True)
    tracking_code = serializers.CharField(source="application.tracking_code", read_only=True)
    scheme_code = serializers.CharField(source="application.scheme.code", read_only=True)
    assessed_by_email = serializers.EmailField(
        source="assessed_by.email", read_only=True, allow_null=True
    )
    conditions = serializers.SerializerMethodField()

    class Meta:
        model = EligibilityAssessment
        fields = (
            "id",
            "application_id",
            "tracking_code",
            "scheme_code",
            "rule_set",
            "rule_set_version",
            "assessment_version",
            "assessment_status",
            "conditions",
            "group_results_snapshot",
            "overall_result",
            "summary",
            "advisory_notice",
            "assessed_by_email",
            "created_at",
        )

    def get_conditions(self, obj):
        if obj.conditions_snapshot:
            return obj.conditions_snapshot
        return EligibilityConditionResultSerializer(obj.condition_results.all(), many=True).data


class DryRunAssessmentInputSerializer(serializers.Serializer):
    """Sample payload allowing administrators to test a rule set before activating it."""
    data = serializers.DictField(required=True)
    documents = serializers.ListField(
        child=serializers.DictField(),
        required=False,
        default=list,
    )
