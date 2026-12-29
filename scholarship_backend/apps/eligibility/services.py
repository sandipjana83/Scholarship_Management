"""Service layer bridging PostgreSQL EligibilityRuleSet models with EligibilityRuleEngine."""

from __future__ import annotations

from typing import Dict, List, Optional

from django.apps import apps as django_apps
from django.db import transaction

from .context_builder import build_application_context
from .engine import (
    ADVISORY_NOTICE,
    AssessmentOutcome,
    ConditionSpec,
    EligibilityRuleEngine,
    EvaluationContext,
    RuleGroupSpec,
)
from .models import (
    EligibilityAssessment,
    EligibilityConditionResult,
    EligibilityRule,
    EligibilityRuleGroup,
    EligibilityRuleSet,
)


def _rule_to_spec(rule: EligibilityRule) -> ConditionSpec:
    return ConditionSpec(
        code=rule.code,
        name=rule.name,
        rule_type=rule.rule_type,
        operator=rule.operator,
        field_path=rule.field_path,
        expected_value=rule.expected_value,
        is_mandatory=rule.is_mandatory,
        description=rule.description,
        rule_id=str(rule.id),
    )


def _compile_rule_set(rule_set: EligibilityRuleSet):
    """Compile PostgreSQL rule_set, nested groups, and rules into immutable engine specs."""
    active_rules = list(
        rule_set.rules.filter(is_active=True).order_by("display_order", "created_at")
    )
    active_groups = list(
        rule_set.groups.filter(is_active=True).order_by("display_order", "created_at")
    )

    rules_by_group: Dict[Optional[str], List[ConditionSpec]] = {}
    for rule in active_rules:
        gid = str(rule.group_id) if rule.group_id else None
        rules_by_group.setdefault(gid, []).append(_rule_to_spec(rule))

    children_by_parent: Dict[Optional[str], List[EligibilityRuleGroup]] = {}
    for grp in active_groups:
        pid = str(grp.parent_group_id) if grp.parent_group_id else None
        children_by_parent.setdefault(pid, []).append(grp)

    def build_group(grp: EligibilityRuleGroup) -> RuleGroupSpec:
        gid = str(grp.id)
        child_specs = tuple(build_group(c) for c in children_by_parent.get(gid, []))
        return RuleGroupSpec(
            code=grp.code,
            name=grp.name,
            logic_operator=grp.logic_operator,
            conditions=tuple(rules_by_group.get(gid, [])),
            child_groups=child_specs,
            is_mandatory=grp.is_mandatory,
        )

    root_conditions = rules_by_group.get(None, [])
    root_groups = [build_group(g) for g in children_by_parent.get(None, [])]
    return root_conditions, root_groups


def dry_run_rule_set(
    rule_set: EligibilityRuleSet,
    ctx: EvaluationContext,
) -> AssessmentOutcome:
    """Evaluate a rule set in memory without writing an EligibilityAssessment row."""
    root_conditions, root_groups = _compile_rule_set(rule_set)
    engine = EligibilityRuleEngine()
    return engine.evaluate(
        ctx=ctx,
        root_conditions=root_conditions,
        groups=root_groups,
        root_logic=rule_set.logic_operator,
    )


@transaction.atomic
def evaluate_application_eligibility(
    application,
    actor=None,
    rule_set: Optional[EligibilityRuleSet] = None,
    request=None,
) -> EligibilityAssessment:
    """
    Evaluate an application against its scheme's active EligibilityRuleSet and persist
    an immutable EligibilityAssessment history record.

    NOTE: Never mutates Application.status to SELECTED or REJECTED.
    """
    active_rule_set = rule_set or (
        EligibilityRuleSet.objects.filter(scheme=application.scheme, is_active=True)
        .order_by("-version", "-created_at")
        .first()
    )

    last_assessment = (
        EligibilityAssessment.objects.filter(application=application)
        .order_by("-assessment_version")
        .first()
    )
    next_version = (last_assessment.assessment_version + 1) if last_assessment else 1

    if active_rule_set is None:
        return EligibilityAssessment.objects.create(
            application=application,
            rule_set=None,
            rule_set_version=0,
            assessment_version=next_version,
            assessment_status=EligibilityAssessment.AssessmentStatus.INCONCLUSIVE,
            overall_result=EligibilityAssessment.OverallResult.INCONCLUSIVE,
            recommendation=EligibilityAssessment.Recommendation.NEEDS_REVIEW,
            rule_results=[],
            summary="No active eligibility rule set is configured for this scheme.",
            advisory_notice=ADVISORY_NOTICE,
            conditions_snapshot=[],
            group_results_snapshot=[],
            assessed_by=actor,
        )

    ctx = build_application_context(application)
    outcome = dry_run_rule_set(active_rule_set, ctx)

    conditions_list = [c.to_dict() for c in outcome.conditions]
    legacy_rec = (
        EligibilityAssessment.Recommendation.LIKELY_ELIGIBLE
        if outcome.overall_result == "eligible_advisory"
        else EligibilityAssessment.Recommendation.NEEDS_REVIEW
    )

    assessment = EligibilityAssessment.objects.create(
        application=application,
        rule_set=active_rule_set,
        rule_set_version=active_rule_set.version,
        assessment_version=next_version,
        assessment_status=outcome.assessment_status,
        overall_result=outcome.overall_result,
        recommendation=legacy_rec,
        rule_results=conditions_list,
        summary=outcome.summary,
        advisory_notice=outcome.advisory_notice,
        conditions_snapshot=conditions_list,
        group_results_snapshot=[g.to_dict() for g in outcome.group_results],
        assessed_by=actor,
    )

    rule_map = {str(r.id): r for r in active_rule_set.rules.all()}
    condition_rows = [
        EligibilityConditionResult(
            assessment=assessment,
            rule=rule_map.get(c.rule_id),
            rule_code=c.rule_code,
            rule_name=c.rule,
            status=c.status,
            actual_value=c.actual_value,
            expected_value=c.expected_value,
            explanation=c.explanation,
        )
        for c in outcome.conditions
    ]
    if condition_rows:
        EligibilityConditionResult.objects.bulk_create(condition_rows)

    AuditLog = next((m for m in django_apps.get_models() if m.__name__ == "AuditLog"), None)
    if AuditLog is not None:
        AuditLog.objects.create(
            actor=actor,
            action="ELIGIBILITY_ASSESSED",
            entity_type="Application",
            entity_id=str(getattr(application, "tracking_code", None) or application.id),
            details={
                "assessment_id": str(assessment.id),
                "assessment_version": assessment.assessment_version,
                "rule_set_id": str(active_rule_set.id),
                "assessment_status": assessment.assessment_status,
                "overall_result": assessment.overall_result,
            },
            ip_address=request.META.get("REMOTE_ADDR") if request else None,
        )

    return assessment