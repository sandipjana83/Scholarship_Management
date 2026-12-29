"""Step 7: Structured Deficiency Report Generator (Advisory Only)."""

from typing import Any, Dict, List
from .matcher import MatchReport


class DeficiencyDetector:
    """Produces a standardized JSON deficiency report without claiming authenticity."""

    ADVISORY_DISCLAIMER = (
        "AI OCR findings are advisory recommendations only and do not verify certificate authenticity. "
        "An authorized Verification Officer must inspect the original document and make the final decision."
    )

    def build_report(
        self,
        document_type: str,
        classification_confidence: float,
        ocr_status: str,
        ocr_confidence: float,
        extracted_fields: Dict[str, Any],
        match_report: MatchReport,
    ) -> Dict[str, Any]:
        potential_issues: List[str] = list(dict.fromkeys(match_report.inconsistencies))

        if ocr_status == "low_confidence":
            potential_issues.append(
                "OCR confidence is low; officer should verify values directly on the original scan"
            )
        if classification_confidence < 0.5:
            potential_issues.append(
                "Document type could not be identified with high confidence"
            )

        # Never auto-approve or declare genuine/fraudulent
        if ocr_status == "failed":
            review_status = "resubmission_recommended"
        elif potential_issues:
            review_status = "manual_review_required"
        else:
            review_status = "ready_for_officer_verification"

        return {
            "document_type": document_type,
            "classification_confidence": classification_confidence,
            "ocr_status": ocr_status,
            "ocr_confidence": ocr_confidence,
            "extracted_fields": extracted_fields,
            "missing_fields": match_report.missing_fields,
            "name_match_score": match_report.name_match_score,
            "potential_issues": potential_issues,
            "review_status": review_status,
            "advisory_note": self.ADVISORY_DISCLAIMER,
        }
