"""
Reusable, framework-agnostic Scholarship Eligibility Rule Engine.

Design guarantees:
- Pure Python (zero Django ORM dependency) for fast, deterministic unit testing.
- Supports Equality, Set membership, Numerical (Decimal), Date, and Document checks.
- Supports recursive AND / OR condition groups with 3-valued logic (passed / failed / inconclusive).
- Incomplete or missing data always yields "inconclusive" — never automatic rejection.
- Produces human-readable explanations for every condition and an advisory-only overall result.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, Iterable, List, Optional, Tuple


ADVISORY_NOTICE = (
    "Advisory eligibility assessment only. Automated rule evaluation does not "
    "constitute final scholarship selection or rejection; final decisions remain "
    "strictly under authorized human officials."
)

# Canonical status constants
STATUS_PASSED = "passed"
STATUS_FAILED = "failed"
STATUS_INCONCLUSIVE = "inconclusive"

# Canonical overall assessment results
OVERALL_ELIGIBLE_ADVISORY = "eligible_advisory"
OVERALL_REQUIRES_REVIEW = "requires_review"
OVERALL_INCONCLUSIVE = "inconclusive"

# Supported operators
OPERATORS = {
    # Equality & membership
    "EQ",
    "NEQ",
    "IN",
    "NOT_IN",
    "CONTAINS",
    # Numerical comparisons
    "GT",
    "LT",
    "GTE",
    "LTE",
    "BETWEEN",
    # Date comparisons
    "DATE_EQ",
    "DATE_BEFORE",
    "DATE_AFTER",
    "DATE_ON_OR_BEFORE",
    "DATE_ON_OR_AFTER",
    "DATE_BETWEEN",
    # Document availability checks
    "DOC_EXISTS",
    "DOC_VERIFIED",
    "DOC_ANY_EXISTS",
}


@dataclass(frozen=True)
class DocumentState:
    """Normalized state of a single uploaded document for an application."""
    doc_code: str
    uploaded: bool = True
    verification_status: str = "PENDING"
    file_name: str = ""


@dataclass(frozen=True)
class ConditionSpec:
    """Declarative representation of a single eligibility rule."""
    code: str
    name: str
    rule_type: str  # EQUALITY, NUMERIC, DATE, DOCUMENT
    operator: str
    field_path: str = ""
    expected_value: Any = None
    is_mandatory: bool = True
    description: str = ""
    rule_id: Optional[str] = None


@dataclass(frozen=True)
class RuleGroupSpec:
    """Recursive AND / OR container holding conditions and/or nested child groups."""
    code: str
    name: str
    logic_operator: str = "AND"  # "AND" or "OR"
    conditions: Tuple[ConditionSpec, ...] = ()
    child_groups: Tuple["RuleGroupSpec", ...] = ()
    is_mandatory: bool = True


@dataclass
class EvaluationContext:
    """Normalized applicant, application, and document data passed into the engine."""
    application_id: Any
    data: Dict[str, Any] = field(default_factory=dict)
    documents: Dict[str, DocumentState] = field(default_factory=dict)
    reference_date: date = field(default_factory=date.today)

    def resolve_field(self, field_path: str) -> Tuple[bool, Any]:
        """
        Resolve dot-notation paths such as 'student.category' or
        'scheme_specific_data.research_proposal_score'.
        Returns (found, value).
        """
        if not field_path:
            return False, None
        current: Any = self.data
        for part in field_path.split("."):
            if isinstance(current, dict) and part in current:
                current = current[part]
            else:
                return False, None
        return True, current


@dataclass
class ConditionOutcome:
    rule_code: str
    rule: str
    status: str  # passed | failed | inconclusive
    explanation: str
    actual_value: Any = None
    expected_value: Any = None
    rule_type: str = ""
    operator: str = ""
    is_mandatory: bool = True
    rule_id: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "rule_code": self.rule_code,
            "rule": self.rule,
            "status": self.status,
            "explanation": self.explanation,
            "actual_value": self.actual_value,
            "expected_value": self.expected_value,
            "rule_type": self.rule_type,
            "operator": self.operator,
            "is_mandatory": self.is_mandatory,
        }


@dataclass
class GroupOutcome:
    group_code: str
    group_name: str
    logic_operator: str
    status: str
    explanation: str
    conditions: List[ConditionOutcome] = field(default_factory=list)
    child_groups: List["GroupOutcome"] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "group_code": self.group_code,
            "group_name": self.group_name,
            "logic_operator": self.logic_operator,
            "status": self.status,
            "explanation": self.explanation,
            "conditions": [c.to_dict() for c in self.conditions],
            "child_groups": [g.to_dict() for g in self.child_groups],
        }


@dataclass
class AssessmentOutcome:
    application_id: Any
    assessment_status: str  # completed | inconclusive
    overall_result: str     # eligible_advisory | requires_review | inconclusive
    conditions: List[ConditionOutcome]
    group_results: List[GroupOutcome]
    summary: str
    advisory_notice: str = ADVISORY_NOTICE

    def to_dict(self) -> Dict[str, Any]:
        return {
            "application_id": self.application_id,
            "assessment_status": self.assessment_status,
            "conditions": [c.to_dict() for c in self.conditions],
            "group_results": [g.to_dict() for g in self.group_results],
            "overall_result": self.overall_result,
            "summary": self.summary,
            "advisory_notice": self.advisory_notice,
        }


class EligibilityRuleEngine:
    """Stateless rule evaluator supporting AND/OR groups, numbers, dates, and documents."""

    @staticmethod
    def _is_missing(value: Any) -> bool:
        if value is None:
            return True
        if isinstance(value, str) and not value.strip():
            return True
        return False

    @staticmethod
    def _to_decimal(value: Any) -> Optional[Decimal]:
        if isinstance(value, bool):
            return None
        try:
            return Decimal(str(value).strip())
        except (InvalidOperation, ValueError, TypeError):
            return None

    @staticmethod
    def _to_date(value: Any) -> Optional[date]:
        if isinstance(value, datetime):
            return value.date()
        if isinstance(value, date):
            return value
        if not isinstance(value, str):
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
            try:
                return datetime.strptime(cleaned, fmt).date()
            except ValueError:
                continue
        try:
            return datetime.fromisoformat(cleaned.replace("Z", "+00:00")).date()
        except ValueError:
            return None

    @staticmethod
    def _norm_str(value: Any) -> Any:
        if isinstance(value, str):
            return value.strip().casefold()
        return value

    def evaluate_condition(
        self,
        spec: ConditionSpec,
        ctx: EvaluationContext,
    ) -> ConditionOutcome:
        op = spec.operator.upper().strip()
        if op not in OPERATORS:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=f"Unsupported rule operator '{spec.operator}'; requires administrator review.",
                actual_value=None,
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        # 1. Document availability & verification checks
        if op in {"DOC_EXISTS", "DOC_VERIFIED", "DOC_ANY_EXISTS"}:
            return self._evaluate_document_condition(spec, op, ctx)

        # Resolve value from applicant/application context
        found, raw_actual = ctx.resolve_field(spec.field_path)
        if not found or self._is_missing(raw_actual):
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=(
                    f"Required field '{spec.field_path}' is missing or incomplete. "
                    "Marked inconclusive for human review rather than automatic rejection."
                ),
                actual_value=None,
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        # 2. Equality & set membership checks
        if op in {"EQ", "NEQ", "IN", "NOT_IN", "CONTAINS"}:
            return self._evaluate_equality_condition(spec, op, raw_actual)

        # 3. Numerical comparisons
        if op in {"GT", "LT", "GTE", "LTE", "BETWEEN"}:
            return self._evaluate_numeric_condition(spec, op, raw_actual)

        # 4. Date comparisons
        return self._evaluate_date_condition(spec, op, raw_actual)

    def _evaluate_document_condition(
        self,
        spec: ConditionSpec,
        op: str,
        ctx: EvaluationContext,
    ) -> ConditionOutcome:
        normalized_docs = {k.strip().upper(): v for k, v in ctx.documents.items()}

        if op == "DOC_ANY_EXISTS":
            codes = spec.expected_value if isinstance(spec.expected_value, (list, tuple)) else [spec.expected_value]
            norm_codes = [str(c).strip().upper() for c in codes if c]
            matched = [c for c in norm_codes if c in normalized_docs and normalized_docs[c].uploaded]
            if matched:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_PASSED,
                    explanation=f"Uploaded document(s) {matched} satisfy required document group {norm_codes}.",
                    actual_value=matched,
                    expected_value=norm_codes,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_FAILED,
                explanation=f"None of the required documents {norm_codes} have been submitted.",
                actual_value=[],
                expected_value=norm_codes,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        doc_code = str(spec.expected_value or spec.field_path).strip().upper()
        doc_state = normalized_docs.get(doc_code)

        if op == "DOC_EXISTS":
            if doc_state and doc_state.uploaded:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_PASSED,
                    explanation=f"Required document '{doc_code}' has been uploaded ({doc_state.file_name or 'file on record'}).",
                    actual_value={"uploaded": True, "verification_status": doc_state.verification_status},
                    expected_value=doc_code,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_FAILED,
                explanation=f"Required document '{doc_code}' has not been uploaded.",
                actual_value={"uploaded": False},
                expected_value=doc_code,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        # DOC_VERIFIED
        if not doc_state or not doc_state.uploaded:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_FAILED,
                explanation=f"Required document '{doc_code}' has not been uploaded for verification.",
                actual_value={"uploaded": False, "verification_status": None},
                expected_value={"doc_code": doc_code, "verification_status": "VERIFIED"},
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        v_status = (doc_state.verification_status or "").upper()
        if v_status == "VERIFIED":
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_PASSED,
                explanation=f"Document '{doc_code}' is uploaded and verified by an authorized official.",
                actual_value={"uploaded": True, "verification_status": v_status},
                expected_value={"doc_code": doc_code, "verification_status": "VERIFIED"},
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )
        if v_status in {"PENDING", "UNDER_REVIEW", "UPLOADED", ""}:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=(
                    f"Document '{doc_code}' is uploaded but verification is still '{v_status or 'PENDING'}'. "
                    "Awaiting human officer verification."
                ),
                actual_value={"uploaded": True, "verification_status": v_status or "PENDING"},
                expected_value={"doc_code": doc_code, "verification_status": "VERIFIED"},
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )
        return ConditionOutcome(
            rule_code=spec.code,
            rule=spec.name,
            status=STATUS_FAILED,
            explanation=f"Document '{doc_code}' verification status is '{v_status}' (requires official review).",
            actual_value={"uploaded": True, "verification_status": v_status},
            expected_value={"doc_code": doc_code, "verification_status": "VERIFIED"},
            rule_type=spec.rule_type,
            operator=op,
            is_mandatory=spec.is_mandatory,
            rule_id=spec.rule_id,
        )

    def _evaluate_equality_condition(
        self,
        spec: ConditionSpec,
        op: str,
        raw_actual: Any,
    ) -> ConditionOutcome:
        actual_norm = self._norm_str(raw_actual)
        expected = spec.expected_value

        if op == "EQ":
            passed = actual_norm == self._norm_str(expected)
            msg = (
                f"Field '{spec.field_path}' value '{raw_actual}' matches expected '{expected}'."
                if passed
                else f"Field '{spec.field_path}' value '{raw_actual}' does not match expected '{expected}'."
            )
        elif op == "NEQ":
            passed = actual_norm != self._norm_str(expected)
            msg = (
                f"Field '{spec.field_path}' value '{raw_actual}' differs from disallowed '{expected}'."
                if passed
                else f"Field '{spec.field_path}' value '{raw_actual}' equals disallowed value '{expected}'."
            )
        elif op == "IN":
            choices = expected if isinstance(expected, (list, tuple, set)) else [expected]
            passed = actual_norm in {self._norm_str(c) for c in choices}
            msg = (
                f"Field '{spec.field_path}' value '{raw_actual}' is within allowed values {list(choices)}."
                if passed
                else f"Field '{spec.field_path}' value '{raw_actual}' is not in allowed values {list(choices)}."
            )
        elif op == "NOT_IN":
            choices = expected if isinstance(expected, (list, tuple, set)) else [expected]
            passed = actual_norm not in {self._norm_str(c) for c in choices}
            msg = (
                f"Field '{spec.field_path}' value '{raw_actual}' is not in excluded values {list(choices)}."
                if passed
                else f"Field '{spec.field_path}' value '{raw_actual}' is in excluded values {list(choices)}."
            )
        else:  # CONTAINS
            passed = str(self._norm_str(expected)) in str(actual_norm)
            msg = (
                f"Field '{spec.field_path}' contains '{expected}'."
                if passed
                else f"Field '{spec.field_path}' value '{raw_actual}' does not contain '{expected}'."
            )

        return ConditionOutcome(
            rule_code=spec.code,
            rule=spec.name,
            status=STATUS_PASSED if passed else STATUS_FAILED,
            explanation=msg,
            actual_value=raw_actual,
            expected_value=expected,
            rule_type=spec.rule_type,
            operator=op,
            is_mandatory=spec.is_mandatory,
            rule_id=spec.rule_id,
        )

    def _evaluate_numeric_condition(
        self,
        spec: ConditionSpec,
        op: str,
        raw_actual: Any,
    ) -> ConditionOutcome:
        actual_num = self._to_decimal(raw_actual)
        if actual_num is None:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=f"Field '{spec.field_path}' value '{raw_actual}' is not a valid number.",
                actual_value=raw_actual,
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        if op == "BETWEEN":
            if not isinstance(spec.expected_value, (list, tuple)) or len(spec.expected_value) != 2:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_INCONCLUSIVE,
                    explanation="BETWEEN rule requires a [min, max] pair in expected_value.",
                    actual_value=str(actual_num),
                    expected_value=spec.expected_value,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            low = self._to_decimal(spec.expected_value[0])
            high = self._to_decimal(spec.expected_value[1])
            if low is None or high is None:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_INCONCLUSIVE,
                    explanation="Configured BETWEEN bounds are not valid numbers.",
                    actual_value=str(actual_num),
                    expected_value=spec.expected_value,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            passed = low <= actual_num <= high
            msg = (
                f"Field '{spec.field_path}' ({actual_num}) is within [{low}, {high}]."
                if passed
                else f"Field '{spec.field_path}' ({actual_num}) is outside [{low}, {high}]."
            )
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_PASSED if passed else STATUS_FAILED,
                explanation=msg,
                actual_value=float(actual_num),
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        expected_num = self._to_decimal(spec.expected_value)
        if expected_num is None:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=f"Configured threshold '{spec.expected_value}' is not a valid number.",
                actual_value=float(actual_num),
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        comparisons = {
            "GT": (actual_num > expected_num, ">"),
            "LT": (actual_num < expected_num, "<"),
            "GTE": (actual_num >= expected_num, ">="),
            "LTE": (actual_num <= expected_num, "<="),
        }
        passed, sym = comparisons[op]
        msg = (
            f"Field '{spec.field_path}' ({actual_num}) satisfies {sym} {expected_num}."
            if passed
            else f"Field '{spec.field_path}' ({actual_num}) does not satisfy {sym} {expected_num}."
        )
        return ConditionOutcome(
            rule_code=spec.code,
            rule=spec.name,
            status=STATUS_PASSED if passed else STATUS_FAILED,
            explanation=msg,
            actual_value=float(actual_num),
            expected_value=float(expected_num),
            rule_type=spec.rule_type,
            operator=op,
            is_mandatory=spec.is_mandatory,
            rule_id=spec.rule_id,
        )

    def _evaluate_date_condition(
        self,
        spec: ConditionSpec,
        op: str,
        raw_actual: Any,
    ) -> ConditionOutcome:
        actual_dt = self._to_date(raw_actual)
        if actual_dt is None:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=f"Field '{spec.field_path}' value '{raw_actual}' is not a valid ISO date.",
                actual_value=str(raw_actual),
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        if op == "DATE_BETWEEN":
            if not isinstance(spec.expected_value, (list, tuple)) or len(spec.expected_value) != 2:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_INCONCLUSIVE,
                    explanation="DATE_BETWEEN requires a [start_date, end_date] pair.",
                    actual_value=actual_dt.isoformat(),
                    expected_value=spec.expected_value,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            start_dt = self._to_date(spec.expected_value[0])
            end_dt = self._to_date(spec.expected_value[1])
            if start_dt is None or end_dt is None:
                return ConditionOutcome(
                    rule_code=spec.code,
                    rule=spec.name,
                    status=STATUS_INCONCLUSIVE,
                    explanation="Configured DATE_BETWEEN bounds are not valid dates.",
                    actual_value=actual_dt.isoformat(),
                    expected_value=spec.expected_value,
                    rule_type=spec.rule_type,
                    operator=op,
                    is_mandatory=spec.is_mandatory,
                    rule_id=spec.rule_id,
                )
            passed = start_dt <= actual_dt <= end_dt
            msg = (
                f"Date '{actual_dt.isoformat()}' is within [{start_dt.isoformat()}, {end_dt.isoformat()}]."
                if passed
                else f"Date '{actual_dt.isoformat()}' is outside [{start_dt.isoformat()}, {end_dt.isoformat()}]."
            )
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_PASSED if passed else STATUS_FAILED,
                explanation=msg,
                actual_value=actual_dt.isoformat(),
                expected_value=[start_dt.isoformat(), end_dt.isoformat()],
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        expected_dt = self._to_date(spec.expected_value)
        if expected_dt is None:
            return ConditionOutcome(
                rule_code=spec.code,
                rule=spec.name,
                status=STATUS_INCONCLUSIVE,
                explanation=f"Configured date threshold '{spec.expected_value}' is not a valid date.",
                actual_value=actual_dt.isoformat(),
                expected_value=spec.expected_value,
                rule_type=spec.rule_type,
                operator=op,
                is_mandatory=spec.is_mandatory,
                rule_id=spec.rule_id,
            )

        comparisons = {
            "DATE_EQ": (actual_dt == expected_dt, "on"),
            "DATE_BEFORE": (actual_dt < expected_dt, "before"),
            "DATE_AFTER": (actual_dt > expected_dt, "after"),
            "DATE_ON_OR_BEFORE": (actual_dt <= expected_dt, "on or before"),
            "DATE_ON_OR_AFTER": (actual_dt >= expected_dt, "on or after"),
        }
        passed, phrase = comparisons[op]
        msg = (
            f"Date '{actual_dt.isoformat()}' is {phrase} '{expected_dt.isoformat()}'."
            if passed
            else f"Date '{actual_dt.isoformat()}' is not {phrase} '{expected_dt.isoformat()}'."
        )
        return ConditionOutcome(
            rule_code=spec.code,
            rule=spec.name,
            status=STATUS_PASSED if passed else STATUS_FAILED,
            explanation=msg,
            actual_value=actual_dt.isoformat(),
            expected_value=expected_dt.isoformat(),
            rule_type=spec.rule_type,
            operator=op,
            is_mandatory=spec.is_mandatory,
            rule_id=spec.rule_id,
        )

    @staticmethod
    def _combine_statuses(statuses: Iterable[str], logic_operator: str) -> str:
        """
        Three-valued Kleene logic for AND / OR groups:
        - AND: any FAILED -> FAILED; else any INCONCLUSIVE -> INCONCLUSIVE; else PASSED.
        - OR : any PASSED -> PASSED; else any INCONCLUSIVE -> INCONCLUSIVE; else FAILED.
        """
        status_list = list(statuses)
        if not status_list:
            return STATUS_INCONCLUSIVE

        logic = (logic_operator or "AND").upper()
        if logic == "OR":
            if STATUS_PASSED in status_list:
                return STATUS_PASSED
            if STATUS_INCONCLUSIVE in status_list:
                return STATUS_INCONCLUSIVE
            return STATUS_FAILED

        # Default: AND
        if STATUS_FAILED in status_list:
            return STATUS_FAILED
        if STATUS_INCONCLUSIVE in status_list:
            return STATUS_INCONCLUSIVE
        return STATUS_PASSED

    def evaluate_group(self, group: RuleGroupSpec, ctx: EvaluationContext) -> GroupOutcome:
        cond_outcomes = [self.evaluate_condition(c, ctx) for c in group.conditions]
        child_outcomes = [self.evaluate_group(cg, ctx) for cg in group.child_groups]

        # Only mandatory children determine group pass/fail; optional rules still appear in audit trail.
        contributing_statuses = [c.status for c in cond_outcomes if c.is_mandatory] + [
            g.status for g in child_outcomes if g.status is not None
        ]
        if not contributing_statuses:
            contributing_statuses = [c.status for c in cond_outcomes]

        group_status = self._combine_statuses(contributing_statuses, group.logic_operator)
        logic = group.logic_operator.upper()
        explanation = (
            f"Group '{group.name}' ({logic}) evaluated to '{group_status}' "
            f"across {len(cond_outcomes)} condition(s) and {len(child_outcomes)} sub-group(s)."
        )
        return GroupOutcome(
            group_code=group.code,
            group_name=group.name,
            logic_operator=logic,
            status=group_status,
            explanation=explanation,
            conditions=cond_outcomes,
            child_groups=child_outcomes,
        )

    def evaluate(
        self,
        ctx: EvaluationContext,
        root_conditions: Iterable[ConditionSpec] = (),
        groups: Iterable[RuleGroupSpec] = (),
        root_logic: str = "AND",
    ) -> AssessmentOutcome:
        flat_conditions: List[ConditionOutcome] = []
        top_statuses: List[str] = []

        for spec in root_conditions:
            outcome = self.evaluate_condition(spec, ctx)
            flat_conditions.append(outcome)
            if spec.is_mandatory:
                top_statuses.append(outcome.status)

        group_outcomes: List[GroupOutcome] = []
        for group in groups:
            g_out = self.evaluate_group(group, ctx)
            group_outcomes.append(g_out)
            if group.is_mandatory:
                top_statuses.append(g_out.status)
            self._collect_flat_conditions(g_out, flat_conditions)

        if not flat_conditions:
            return AssessmentOutcome(
                application_id=ctx.application_id,
                assessment_status="inconclusive",
                overall_result=OVERALL_INCONCLUSIVE,
                conditions=[],
                group_results=[],
                summary="No active eligibility rules are configured for this scheme.",
            )

        combined = self._combine_statuses(top_statuses or [c.status for c in flat_conditions], root_logic)

        if combined == STATUS_PASSED:
            assessment_status = "completed"
            overall_result = OVERALL_ELIGIBLE_ADVISORY
            summary = "All configured mandatory conditions passed. Forward for authorized human review."
        elif combined == STATUS_INCONCLUSIVE:
            assessment_status = "inconclusive"
            overall_result = OVERALL_INCONCLUSIVE
            summary = (
                "Incomplete or unverified applicant information prevented a conclusive assessment. "
                "Flagged for officer review / deficiency follow-up (not automatically rejected)."
            )
        else:
            assessment_status = "completed"
            overall_result = OVERALL_REQUIRES_REVIEW
            summary = (
                "One or more configured eligibility conditions were not satisfied. "
                "Routed for authorized human review rather than automatic rejection."
            )

        return AssessmentOutcome(
            application_id=ctx.application_id,
            assessment_status=assessment_status,
            overall_result=overall_result,
            conditions=flat_conditions,
            group_results=group_outcomes,
            summary=summary,
        )

    def _collect_flat_conditions(self, group_outcome: GroupOutcome, target: List[ConditionOutcome]) -> None:
        target.extend(group_outcome.conditions)
        for child in group_outcome.child_groups:
            self._collect_flat_conditions(child, target)
