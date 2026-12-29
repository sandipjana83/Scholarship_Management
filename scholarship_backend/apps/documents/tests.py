from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from core.validators import validate_uploaded_document


class DocumentValidatorTests(TestCase):
    def test_valid_pdf_passes_validation(self):
        pdf = SimpleUploadedFile("cert.pdf", b"%PDF-1.4 sample content", content_type="application/pdf")
        digest = validate_uploaded_document(pdf)
        self.assertEqual(len(digest), 64)

    def test_disguised_executable_rejected(self):
        fake_pdf = SimpleUploadedFile("evil.pdf", b"MZ\x90\x00not-a-pdf", content_type="application/pdf")
        with self.assertRaises(ValidationError):
            validate_uploaded_document(fake_pdf)
