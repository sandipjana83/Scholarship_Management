from datetime import date
from django.core.management.base import BaseCommand
from apps.schemes.models import EligibilityRule, ScholarshipScheme, SchemeDocumentRequirement


class Command(BaseCommand):
    help = "Seeds configurable DEMONSTRATION NFST and NOS schemes (sample development rules only)."

    def handle(self, *args, **options):
        nfst, _ = ScholarshipScheme.objects.get_or_create(
            code="NFST-DEMO",
            defaults={
                "name": "National Fellowship for Scheduled Tribe (Demo Configuration)",
                "academic_year": "2026-27",
                "description": "Demonstration configuration for NFST workflow testing. Not official MoTA criteria.",
                "application_start_date": date(2026, 7, 1),
                "application_deadline": date(2026, 12, 31),
                "total_slots": 750,
                "is_demo_config": True,
                "workflow_config": {"requires_research_proposal": True},
            },
        )
        SchemeDocumentRequirement.objects.get_or_create(
            scheme=nfst,
            doc_code="ST_CERTIFICATE",
            defaults={
                "label": "Scheduled Tribe Community Certificate",
                "is_mandatory": True,
                "expected_ocr_fields": ["applicant_name", "tribe_name", "issuing_authority"],
            },
        )
        SchemeDocumentRequirement.objects.get_or_create(
            scheme=nfst,
            doc_code="PG_MARKSHEET",
            defaults={
                "label": "Postgraduate Final Marksheet",
                "is_mandatory": True,
                "expected_ocr_fields": ["applicant_name", "percentage", "university"],
            },
        )
        EligibilityRule.objects.get_or_create(
            scheme=nfst,
            field_key="category",
            defaults={
                "rule_name": "ST Category Check (Demo)",
                "operator": "eq",
                "expected_value": "ST",
                "is_mandatory": True,
                "is_demo_rule": True,
            },
        )
        EligibilityRule.objects.get_or_create(
            scheme=nfst,
            field_key="qualifying_percentage",
            defaults={
                "rule_name": "Minimum PG Percentage (Demo)",
                "operator": "gte",
                "expected_value": 55,
                "is_mandatory": True,
                "is_demo_rule": True,
            },
        )

        nos, _ = ScholarshipScheme.objects.get_or_create(
            code="NOS-DEMO",
            defaults={
                "name": "National Overseas Scholarship (Demo Configuration)",
                "academic_year": "2026-27",
                "description": "Demonstration configuration for NOS workflow testing. Not official MoTA criteria.",
                "application_start_date": date(2026, 7, 1),
                "application_deadline": date(2026, 12, 31),
                "total_slots": 20,
                "is_demo_config": True,
                "workflow_config": {"requires_foreign_offer_letter": True},
            },
        )
        SchemeDocumentRequirement.objects.get_or_create(
            scheme=nos,
            doc_code="ST_CERTIFICATE",
            defaults={
                "label": "Scheduled Tribe Community Certificate",
                "is_mandatory": True,
                "expected_ocr_fields": ["applicant_name", "tribe_name"],
            },
        )
        SchemeDocumentRequirement.objects.get_or_create(
            scheme=nos,
            doc_code="INCOME_CERTIFICATE",
            defaults={
                "label": "Family Annual Income Certificate",
                "is_mandatory": True,
                "expected_ocr_fields": ["applicant_name", "annual_income"],
            },
        )
        EligibilityRule.objects.get_or_create(
            scheme=nos,
            field_key="annual_family_income_inr",
            defaults={
                "rule_name": "Family Income Cap (Demo)",
                "operator": "lte",
                "expected_value": 600000,
                "is_mandatory": True,
                "is_demo_rule": True,
            },
        )
        self.stdout.write(self.style.SUCCESS("Seeded NFST-DEMO and NOS-DEMO schemes successfully."))
