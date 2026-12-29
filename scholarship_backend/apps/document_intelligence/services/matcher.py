"""Step 6: Application Data Matching and Cross-Field Consistency Checks."""

from dataclasses import dataclass, field
from difflib import SequenceMatcher
from typing import Any, Dict, List, Optional


REQUIRED_FIELDS_BY_TYPE = {
    "ST Certificate": ["name", "certificate_number"],
    "Academic Certificate": ["name", "institution", "qualification"],
    "Admission Document": ["name", "institution"],
    "Research Document": ["name", "institution", "qualification"],
    "Identity Document": ["name"],
    "Other Scheme-Specific Document": ["name"],
}


def _normalize(value: str) -> str:
    return " ".join((value or "").lower().replace(".", " ").split())


def name_similarity(a: str, b: str) -> float:
    na, nb = _normalize(a), _normalize(b)
    if not na or not nb:
        return 0.0
    return round(SequenceMatcher(None, na, nb).ratio(), 3)


@dataclass
class MatchReport:
    name_match_score: Optional[float]
    missing_fields: List[str] = field(default_factory=list)
    inconsistencies: List[str] = field(default_factory=list)
    needs_manual_confirmation: bool = True


class ApplicationDataMatcher:
    """Compares extracted OCR fields against the student's submitted application."""

    def match(
        self,
        document_type: str,
        extracted_fields: Dict[str, Any],
        application_data: Dict[str, Any],
        required_fields: Optional[List[str]] = None,
        ocr_status: str = "success",
        is_low_quality: bool = False,
    ) -> MatchReport:
        missing: List[str] = []
        issues: List[str] = []

        if ocr_status == "failed" or is_low_quality:
            issues.append(
                "Document appears unreadable or low resolution; manual inspection or clearer upload required"
            )

        expected = required_fields or REQUIRED_FIELDS_BY_TYPE.get(document_type, ["name"])
        for req in expected:
            if not extracted_fields.get(req):
                missing.append(req)
                issues.append(f"{req.replace('_', ' ').title()} could not be extracted")

        # 1. Applicant name comparison
        app_name = application_data.get("full_name") or application_data.get("applicant_name") or ""
        doc_name = extracted_fields.get("name") or ""
        score: Optional[float] = None

        if app_name and doc_name:
            score = name_similarity(app_name, doc_name)
            if score < 0.72:
                issues.append(
                    f"Applicant name mismatch: document shows '{doc_name}', application has '{app_name}'"
                )
            elif score < 0.92:
                issues.append("Applicant name requires manual confirmation")
        elif app_name and not doc_name:
            issues.append("Applicant name requires manual confirmation")

        # 2. Expected document type mismatch check (if student uploaded under a specific slot)
        expected_doc_type = application_data.get("expected_document_type")
        if (
            expected_doc_type
            and document_type != "Other Scheme-Specific Document"
            and _normalize(expected_doc_type) not in _normalize(document_type)
            and _normalize(document_type) not in _normalize(expected_doc_type)
        ):
            issues.append(
                f"Uploaded file looks like '{document_type}' instead of expected '{expected_doc_type}'"
            )

        # 3. Institution consistency check
        app_inst = application_data.get("university_name") or application_data.get("institution") or ""
        doc_inst = extracted_fields.get("institution") or ""
        if app_inst and doc_inst and name_similarity(app_inst, doc_inst) < 0.6:
            issues.append(
                f"Institution differs from application profile ('{doc_inst}' vs '{app_inst}')"
            )

        # 4. Academic percentage consistency check (tolerance +-1%)
        app_pct = application_data.get("qualifying_percentage")
        doc_pct = extracted_fields.get("percentage")
        if app_pct is not None and doc_pct is not None:
            try:
                if abs(float(app_pct) - float(doc_pct)) > 1.0:
                    issues.append(
                        f"Percentage mismatch: document shows {doc_pct}%, application states {app_pct}%"
                    )
            except (TypeError, ValueError):
                pass

        return MatchReport(
            name_match_score=score,
            missing_fields=missing,
            inconsistencies=issues,
            needs_manual_confirmation=True,  # Always requires authorized officer confirmation
        )
