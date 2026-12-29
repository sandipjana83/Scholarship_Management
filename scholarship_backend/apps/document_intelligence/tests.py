"""Unit tests for the Document Intelligence pipeline (no external OCR binary required)."""

import io
import unittest
import numpy as np

from services.validators import DocumentValidationError, validate_uploaded_document
from services.classifier import DocumentClassifier
from services.extractor import InformationExtractor
from services.matcher import ApplicationDataMatcher
from services.deficiency_detector import DeficiencyDetector
from services.ocr_service import OCRResult
from services.pipeline import DocumentIntelligencePipeline
from services.preprocessor import PreprocessedPage


class MockPreprocessor:
    def process_file(self, file_path: str):
        dummy_img = np.zeros((100, 100), dtype=np.uint8)
        return [PreprocessedPage(1, dummy_img, blur_score=120.0, skew_angle=0.0, is_low_quality=False)]


class MockOCRService:
    def __init__(self, text: str, conf: float = 0.88, status: str = "success"):
        self._text = text
        self._conf = conf
        self._status = status

    def extract_text(self, page_images):
        return OCRResult("mock", self._text, self._conf, len(page_images), self._status)


class TestDocumentIntelligence(unittest.TestCase):
    def test_validator_accepts_valid_pdf_and_rejects_fake_pdf(self):
        valid_pdf = io.BytesIO(b"%PDF-1.7 sample pdf content")
        ext, size = validate_uploaded_document(valid_pdf, "marksheet.pdf", "application/pdf")
        self.assertEqual(ext, ".pdf")
        self.assertGreater(size, 0)

        fake_pdf = io.BytesIO(b"MZ_NOT_A_PDF_EXECUTABLE")
        with self.assertRaises(DocumentValidationError):
            validate_uploaded_document(fake_pdf, "virus.pdf", "application/pdf")

    def test_classifier_identifies_st_and_academic_certificates(self):
        clf = DocumentClassifier()
        st = clf.classify("Office of Sub-Divisional Officer Scheduled Tribe Caste Certificate")
        self.assertEqual(st.document_type, "ST Certificate")
        self.assertGreaterEqual(st.confidence, 0.5)

        acad = clf.classify("Jadavpur University Statement of Marks CGPA 8.4 Percentage 78.4%")
        self.assertEqual(acad.document_type, "Academic Certificate")

    def test_extractor_extracts_structured_fields(self):
        sample = (
            "Jadavpur University\n"
            "Statement of Marks\n"
            "Applicant Name: Rahul Kumar\n"
            "Certificate No: JU-2025-8841\n"
            "Qualification: M.Sc. Computer Science\n"
            "Percentage: 78.4%\n"
            "Date: 15/06/2025\n"
        )
        fields = InformationExtractor().extract(sample, "Academic Certificate")
        self.assertEqual(fields["name"], "Rahul Kumar")
        self.assertEqual(fields["certificate_number"], "JU-2025-8841")
        self.assertEqual(fields["percentage"], 78.4)
        self.assertIn("15/06/2025", fields["dates_found"])

    def test_pipeline_flags_name_mismatch_and_requires_manual_review(self):
        sample_ocr = (
            "Jadavpur University Statement of Marks\n"
            "Candidate Name: Rahul K.\n"
            "Degree: M.Sc. Computer Science\n"
        )
        pipeline = DocumentIntelligencePipeline(
            preprocessor=MockPreprocessor(),
            ocr_service=MockOCRService(sample_ocr),
        )
        report = pipeline.analyze_file(
            file_path="dummy.pdf",
            filename="marksheet.pdf",
            application_data={
                "full_name": "Rahul Kumar",
                "university_name": "Jadavpur University",
            },
        )
        self.assertEqual(report["document_type"], "Academic Certificate")
        self.assertEqual(report["ocr_status"], "success")
        self.assertEqual(report["review_status"], "manual_review_required")
        self.assertTrue(any("manual confirmation" in i or "mismatch" in i for i in report["potential_issues"]))
        self.assertIn("advisory", report["advisory_note"].lower())

    def test_pipeline_never_auto_declares_authentic_even_on_perfect_match(self):
        sample_ocr = (
            "Scheduled Tribe Caste Certificate\n"
            "Certificate No: ST/JH/2021/048291\n"
            "Applicant Name: Sandip Jana\n"
            "Issued by Sub-Divisional Officer\n"
        )
        pipeline = DocumentIntelligencePipeline(
            preprocessor=MockPreprocessor(),
            ocr_service=MockOCRService(sample_ocr, conf=0.95),
        )
        report = pipeline.analyze_file(
            file_path="st.pdf",
            filename="st_cert.pdf",
            application_data={"full_name": "Sandip Jana"},
        )
        # Must NEVER return "approved" or "authentic" — always waits for officer verification
        self.assertEqual(report["review_status"], "ready_for_officer_verification")


if __name__ == "__main__":
    unittest.main()
