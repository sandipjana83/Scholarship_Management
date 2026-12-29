"""
Seeds illustrative, clearly flagged DEMONSTRATION eligibility rules for testing.
These rules are NOT official NFST or NOS criteria.
"""

from django.core.management.base import BaseCommand
from apps.schemes.models import ScholarshipScheme
from apps.eligibility.models import (
    EligibilityRule,
    EligibilityRuleGroup,
    EligibilityRuleSet,
    LogicOperator,
    RuleOperator,
    RuleType,
)


class Command(BaseCommand):
    help = "Seed illustrative demonstration eligibility rules (clearly flagged as demonstration data)."

    def handle(self, *args, **options):
        schemes = ScholarshipScheme.objects.all()
        if not schemes.exists():
            self.stdout.write(self.style.WARNING("No schemes found in PostgreSQL. Seed schemes first."))
            return

        for scheme in schemes:
            rule_set, created = EligibilityRuleSet.objects.get_or_create(
                scheme=scheme,
                version=1,
                defaults={
                    "name": f"Demonstration Eligibility Rules ({scheme.code})",
                    "description": (
                        "Illustrative rules for development and demo testing only. "
                        "Replace with official scheme rules via Admin API."
                    ),
                    "logic_operator": LogicOperator.AND,
                    "is_active": True,
                    "is_demonstration_data": True,
                },
            )
            if not created:
                self.stdout.write(f"Rule set v1 already exists for {scheme.code}; skipping.")
                continue

            # Top-level rule 1: Category equality check
            EligibilityRule.objects.create(
                rule_set=rule_set,
                code="DEMO_CATEGORY",
                name="Category requirement",
                description="Illustrative category match check.",
                rule_type=RuleType.EQUALITY,
                field_path="student.category",
                operator=RuleOperator.EQ,
                expected_value="ST",
                display_order=1,
                is_demonstration_data=True,
            )

            # Nested OR group: Academic qualification (percentage >= 55 OR CGPA >= 6.0)
            acad_group = EligibilityRuleGroup.objects.create(
                rule_set=rule_set,
                code="DEMO_ACADEMIC_GROUP",
                name="Academic qualification (OR group)",
                logic_operator=LogicOperator.OR,
                display_order=2,
            )
            EligibilityRule.objects.create(
                rule_set=rule_set,
                group=acad_group,
                code="DEMO_MIN_PERCENTAGE",
                name="Academic qualification (percentage)",
                rule_type=RuleType.NUMERIC,
                field_path="student.qualifying_percentage",
                operator=RuleOperator.GTE,
                expected_value=55,
                display_order=1,
                is_demonstration_data=True,
            )
            EligibilityRule.objects.create(
                rule_set=rule_set,
                group=acad_group,
                code="DEMO_MIN_CGPA",
                name="Academic qualification (CGPA)",
                rule_type=RuleType.NUMERIC,
                field_path="scheme_specific_data.cgpa",
                operator=RuleOperator.GTE,
                expected_value=6.0,
                display_order=2,
                is_demonstration_data=True,
            )

            # Top-level rule 3: Date comparison (DOB on or after illustrative cutoff)
            EligibilityRule.objects.create(
                rule_set=rule_set,
                code="DEMO_DOB_CUTOFF",
                name="Date of birth cutoff (illustrative)",
                rule_type=RuleType.DATE,
                field_path="student.date_of_birth",
                operator=RuleOperator.DATE_ON_OR_AFTER,
                expected_value="1990-01-01",
                display_order=3,
                is_demonstration_data=True,
            )

            # Top-level rule 4: Required admission document exists
            EligibilityRule.objects.create(
                rule_set=rule_set,
                code="DEMO_ADMISSION_DOC",
                name="Required document",
                description="Illustrative check that an admission letter document has been submitted.",
                rule_type=RuleType.DOCUMENT,
                field_path="",
                operator=RuleOperator.DOC_EXISTS,
                expected_value="ADMISSION_LETTER",
                display_order=4,
                is_demonstration_data=True,
            )

            self.stdout.write(self.style.SUCCESS(f"Seeded demonstration rule set v1 for {scheme.code}."))
