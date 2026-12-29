from django.contrib import admin

from .models import (
    EligibilityAssessment,
    EligibilityConditionResult,
    EligibilityRule,
    EligibilityRuleGroup,
    EligibilityRuleSet,
)


class EligibilityRuleInline(admin.TabularInline):
    model = EligibilityRule
    extra = 0


@admin.register(EligibilityRuleSet)
class EligibilityRuleSetAdmin(admin.ModelAdmin):
    list_display = ("name", "scheme", "version", "logic_operator", "is_active", "is_demonstration_data")
    list_filter = ("scheme", "is_active", "is_demonstration_data")
    inlines = [EligibilityRuleInline]


@admin.register(EligibilityRuleGroup)
class EligibilityRuleGroupAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "rule_set", "logic_operator", "is_mandatory", "is_active")
    list_filter = ("logic_operator", "is_active")


@admin.register(EligibilityAssessment)
class EligibilityAssessmentAdmin(admin.ModelAdmin):
    list_display = ("application", "assessment_version", "assessment_status", "overall_result", "created_at")
    list_filter = ("assessment_status", "overall_result")
    readonly_fields = (
        "application",
        "rule_set",
        "rule_set_version",
        "assessment_version",
        "assessment_status",
        "overall_result",
        "conditions_snapshot",
        "group_results_snapshot",
        "assessed_by",
        "created_at",
    )


@admin.register(EligibilityConditionResult)
class EligibilityConditionResultAdmin(admin.ModelAdmin):
    list_display = ("assessment", "rule_code", "rule_name", "status")
    list_filter = ("status",)
