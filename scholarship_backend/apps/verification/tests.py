from django.test import TestCase
from apps.verification.models import DocumentVerification


class VerificationModelTests(TestCase):
    def test_decision_choices_exist(self):
        self.assertIn("VERIFIED", DocumentVerification.Decision.values)
        self.assertIn("DEFICIENT", DocumentVerification.Decision.values)
