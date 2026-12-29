"""
Comprehensive unit tests for the Configurable Scholarship Eligibility Rule Engine.

Run directly without a database:
    python -m unittest apps.eligibility.tests
Or via Django test runner:
    python manage.py test apps.eligibility
"""

import unittest

from apps.eligibility.engine import (
    ADVISORY_NOTICE,
    ConditionSpec,
    DocumentState,
    EligibilityRuleEngine,
    EvaluationContext,
    OVERALL_ELIGIBLE_ADVISORY,
    OVERALL_INCONCLUSIVE,
    OVERALL_REQUIRES_REVIEW,
    RuleGroupSpec,
    STATUS_FAILED,
    STATUS_INCONCLUSIVE,
    STATUS_PASSED,
)


class EligibilityRuleEngineTests(unittest.TestCase):
    def setUp(self):
        self.engine = EligibilityRuleEngine()

    def test_demonstration_scenario_matches_expected_output_shape(self):
        """Illustrative scenario: category passes, academic passes, required doc missing -> requires_review."""
        rules = [
            ConditionSpec(
                code="DEMO_CATEGORY",
                name="Category requirement",
                rule_type="EQUALITY",
                operator="EQ",
                field_path="student.category",
                expected_value="ST",
            ),
            ConditionSpec(
                code="DEMO_ACADEMIC",
                name="Academic qualification",
                rule_type="NUMERIC",
                operator="GTE",
                field_path="student.qualifying_percentage",
                expected_value=60,
            ),
            ConditionSpec(
                code="DEMO_DOC",
                name="Required document",
                rule_type="DOCUMENT",
                operator="DOC_EXISTS",
                expected_value="ADMISSION_LETTER",
            ),
        ]
        ctx = EvaluationContext(
            application_id=1001,
            data={
                "student": {
                    "category": "ST",
                    "qualifying_percentage": 74.5,
                }
            },
            documents={},  # Admission letter missing
        )

        result = self.engine.evaluate(ctx, root_conditions=rules).to_dict()

        self.assertEqual(result["application_id"], 1001)
        self.assertEqual(result["assessment_status"], "completed")
        self.assertEqual(result["overall_result"], OVERALL_REQUIRES_REVIEW)
        self.assertEqual(result["advisory_notice"], ADVISORY_NOTICE)

        status_by_name = {c["rule"]: c["status"] for c in result["conditions"]}
        self.assertEqual(
            status_by_name,
            {
                "Category requirement": STATUS_PASSED,
                "Academic qualification": STATUS_PASSED,
                "Required document": STATUS_FAILED,
            },
        )
        for cond in result["conditions"]:
            self.assertTrue(cond["explanation"])

    def test_all_conditions_passed_returns_advisory_eligible_not_selected(self):
        rules = [
            ConditionSpec("R1", "Category", "EQUALITY", "IN", "student.category", ["ST"]),
            ConditionSpec("R2", "Income cap", "NUMERIC", "LTE", "student.annual_family_income_inr", 800000),
            ConditionSpec("R3", "Admission doc", "DOCUMENT", "DOC_EXISTS", expected_value="ADMISSION_LETTER"),
        ]
        ctx = EvaluationContext(
            application_id="app-2001",
            data={"student": {"category": "ST", "annual_family_income_inr": 450000}},
            documents={"ADMISSION_LETTER": DocumentState("ADMISSION_LETTER", uploaded=True)},
        )

        result = self.engine.evaluate(ctx, root_conditions=rules)
        self.assertEqual(result.assessment_status, "completed")
        self.assertEqual(result.overall_result, OVERALL_ELIGIBLE_ADVISORY)

    def test_incomplete_information_yields_inconclusive_never_auto_rejection(self):
        rules = [
            ConditionSpec("R1", "Category", "EQUALITY", "EQ", "student.category", "ST"),
            ConditionSpec("R2", "Percentage", "NUMERIC", "GTE", "student.qualifying_percentage", 55),
        ]
        ctx = EvaluationContext(
            application_id="app-2002",
            data={"student": {"category": "ST", "qualifying_percentage": None}},
        )

        result = self.engine.evaluate(ctx, root_conditions=rules)
        self.assertEqual(result.assessment_status, "inconclusive")
        self.assertEqual(result.overall_result, OVERALL_INCONCLUSIVE)
        self.assertEqual(result.conditions[1].status, STATUS_INCONCLUSIVE)
        self.assertIn("missing or incomplete", result.conditions[1].explanation)

    def test_numeric_operators_gt_lt_gte_lte_between(self):
        rules = [
            ConditionSpec("N1", "GT", "NUMERIC", "GT", "metrics.a", 10),
            ConditionSpec("N2", "LT", "NUMERIC", "LT", "metrics.b", 20),
            ConditionSpec("N3", "GTE", "NUMERIC", "GTE", "metrics.c", 50),
            ConditionSpec("N4", "LTE", "NUMERIC", "LTE", "metrics.d", 100),
            ConditionSpec("N5", "BETWEEN", "NUMERIC", "BETWEEN", "metrics.e", [60, 80]),
        ]
        ctx = EvaluationContext(
            application_id="app-num",
            data={"metrics": {"a": 11, "b": 19.5, "c": 50, "d": 100, "e": 72.25}},
        )
        result = self.engine.evaluate(ctx, root_conditions=rules)
        self.assertEqual(result.overall_result, OVERALL_ELIGIBLE_ADVISORY)
        self.assertTrue(all(c.status == STATUS_PASSED for c in result.conditions))

    def test_date_comparisons_before_after_between(self):
        rules = [
            ConditionSpec("D1", "DOB after cutoff", "DATE", "DATE_ON_OR_AFTER", "student.date_of_birth", "1995-01-01"),
            ConditionSpec("D2", "Submitted before deadline", "DATE", "DATE_BEFORE", "application.submitted_at", "2027-03-31"),
            ConditionSpec("D3", "Admission window", "DATE", "DATE_BETWEEN", "scheme_specific_data.admission_date", ["2026-07-01", "2026-12-31"]),
        ]
        ctx = EvaluationContext(
            application_id="app-date",
            data={
                "student": {"date_of_birth": "2002-05-14"},
                "application": {"submitted_at": "2026-12-20"},
                "scheme_specific_data": {"admission_date": "2026-08-15"},
            },
        )
        result = self.engine.evaluate(ctx, root_conditions=rules)
        self.assertEqual(result.overall_result, OVERALL_ELIGIBLE_ADVISORY)

    def test_nested_and_or_groups(self):
        # Must pass Category AND (Percentage >= 60 OR CGPA >= 7.0)
        cat_rule = ConditionSpec("C1", "Category", "EQUALITY", "EQ", "student.category", "ST")
        acad_or_group = RuleGroupSpec(
            code="G_ACAD",
            name="Academic Threshold",
            logic_operator="OR",
            conditions=(
                ConditionSpec("A1", "Percentage", "NUMERIC", "GTE", "student.qualifying_percentage", 60),
                ConditionSpec("A2", "CGPA", "NUMERIC", "GTE", "scheme_specific_data.cgpa", 7.0),
            ),
        )

        # Fails percentage (54), passes CGPA (7.4) -> OR group passes -> overall passes
        ctx_pass = EvaluationContext(
            application_id="app-or-pass",
            data={
                "student": {"category": "ST", "qualifying_percentage": 54},
                "scheme_specific_data": {"cgpa": 7.4},
            },
        )
        res_pass = self.engine.evaluate(ctx_pass, root_conditions=[cat_rule], groups=[acad_or_group])
        self.assertEqual(res_pass.overall_result, OVERALL_ELIGIBLE_ADVISORY)
        self.assertEqual(res_pass.group_results[0].status, STATUS_PASSED)

        # Fails percentage (54) and CGPA missing -> OR group is inconclusive (not auto-rejected)
        ctx_inc = EvaluationContext(
            application_id="app-or-inc",
            data={
                "student": {"category": "ST", "qualifying_percentage": 54},
                "scheme_specific_data": {},
            },
        )
        res_inc = self.engine.evaluate(ctx_inc, root_conditions=[cat_rule], groups=[acad_or_group])
        self.assertEqual(res_inc.assessment_status, "inconclusive")
        self.assertEqual(res_inc.overall_result, OVERALL_INCONCLUSIVE)

    def test_document_verified_pending_is_inconclusive(self):
        rules = [
            ConditionSpec("DOC_V", "Verified ST Certificate", "DOCUMENT", "DOC_VERIFIED", expected_value="ST_CERT"),
            ConditionSpec("DOC_ANY", "Any ID Proof", "DOCUMENT", "DOC_ANY_EXISTS", expected_value=["AADHAAR", "PASSPORT"]),
        ]
        ctx = EvaluationContext(
            application_id="app-doc-pending",
            documents={
                "ST_CERT": DocumentState("ST_CERT", uploaded=True, verification_status="PENDING"),
                "PASSPORT": DocumentState("PASSPORT", uploaded=True, verification_status="PENDING"),
            },
        )
        res = self.engine.evaluate(ctx, root_conditions=rules)
        self.assertEqual(res.conditions[0].status, STATUS_INCONCLUSIVE)
        self.assertEqual(res.conditions[1].status, STATUS_PASSED)
        self.assertEqual(res.overall_result, OVERALL_INCONCLUSIVE)


if __name__ == "__main__":
    unittest.main()
