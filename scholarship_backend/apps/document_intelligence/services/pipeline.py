"""End-to-End Document Intelligence Pipeline Orchestrator (Steps 1-7)."""

from typing import Any, Dict, List, Optional

from .classifier import DocumentClassifier
from .deficiency_detector import DeficiencyDetector
from .extractor import InformationExtractor
from .matcher import ApplicationDataMatcher
from .ocr_service import OCRService
from .preprocessor import DocumentPreprocessor


class DocumentIntelligencePipeline:
    """Coordinates preprocessing, OCR, classification, extraction, matching, and reporting."""

    def __init__(
        self,
        preprocessor: Optional[DocumentPreprocessor] = None,
        ocr_service: Optional[OCRService] = None,
        classifier: Optional[DocumentClassifier] = None,
        extractor: Optional[InformationExtractor] = None,
        matcher: Optional[ApplicationDataMatcher] = None,
        detector: Optional[DeficiencyDetector] = None,
    ):
        self.preprocessor = preprocessor or DocumentPreprocessor()
        self.ocr_service = ocr_service or OCRService()
        self.classifier = classifier or DocumentClassifier()
        self.extractor = extractor or InformationExtractor()
        self.matcher = matcher or ApplicationDataMatcher()
        self.detector = detector or DeficiencyDetector()

    def analyze_file(
        self,
        file_path: str,
        filename: str,
        application_data: Dict[str, Any],
        required_fields: Optional[List[str]] = None,
        custom_field_patterns: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        # Step 2: Preprocess PDF/Image
        pages = self.preprocessor.process_file(file_path)
        any_low_quality = any(p.is_low_quality for p in pages)

        # Step 3: Run OCR
        ocr_result = self.ocr_service.extract_text([p.image for p in pages])

        # Step 4: Classify document type
        classification = self.classifier.classify(ocr_result.full_text, filename=filename)

        # Step 5: Extract structured fields
        extracted_fields = self.extractor.extract(
            ocr_result.full_text,
            document_type=classification.document_type,
            custom_field_patterns=custom_field_patterns,
        )

        # Step 6: Compare against student application data
        match_report = self.matcher.match(
            document_type=classification.document_type,
            extracted_fields=extracted_fields,
            application_data=application_data,
            required_fields=required_fields,
            ocr_status=ocr_result.ocr_status,
            is_low_quality=any_low_quality,
        )

        # Step 7: Build structured deficiency report
        report = self.detector.build_report(
            document_type=classification.document_type,
            classification_confidence=classification.confidence,
            ocr_status=ocr_result.ocr_status,
            ocr_confidence=ocr_result.average_confidence,
            extracted_fields=extracted_fields,
            match_report=match_report,
        )
        report["extracted_text"] = ocr_result.full_text
        report["ocr_engine"] = ocr_result.engine
        report["page_count"] = ocr_result.page_count
        return report
