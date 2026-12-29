from django.test import TestCase
from apps.selection.models import SelectionRecord


class SelectionModelTests(TestCase):
    def test_selection_outcomes(self):
        self.assertIn("SELECTED", SelectionRecord.Outcome.values)
        self.assertIn("WAITLISTED", SelectionRecord.Outcome.values)
