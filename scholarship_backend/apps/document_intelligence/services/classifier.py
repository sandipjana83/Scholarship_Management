"""Step 4: Rule-based Document Classifier across 6 scholarship document categories."""

from dataclasses import dataclass
from typing import Dict, List, Optional


DEFAULT_DOCUMENT_PATTERNS: Dict[str, List[str]] = {
    "ST Certificate": [
        "scheduled tribe",
        "caste certificate",
        "tribal certificate",
        "belongs to the",
        "sub-divisional officer",
        "tehsildar",
        "district magistrate",
        "st certificate",
    ],
    "Academic Certificate": [
        "marksheet",
        "statement of marks",
        "grade card",
        "provisional degree",
        "degree certificate",
        "cgpa",
        "percentage",
        "university",
        "examination",
        "semester",
    ],
    "Admission Document": [
        "admission letter",
        "offer of admission",
        "provisional admission",
        "bonafide",
        "enrolled",
        "enrollment number",
        "registrar",
        "unconditional offer",
    ],
    "Research Document": [
        "ph.d",
        "phd",
        "m.phil",
        "research proposal",
        "supervisor",
        "synopsis",
        "doctoral",
        "fellowship",
        "thesis",
    ],
    "Identity Document": [
        "aadhaar",
        "unique identification",
        "passport",
        "republic of india",
        "election commission",
        "permanent account number",
        "date of birth",
        "identity card",
    ],
}


@dataclass
class ClassificationResult:
    document_type: str
    confidence: float
    matched_keywords: List[str]


class DocumentClassifier:
    """Identifies the likely document type using keyword scoring + optional scheme patterns."""

    def __init__(self, extra_scheme_patterns: Optional[Dict[str, List[str]]] = None):
        self.patterns = dict(DEFAULT_DOCUMENT_PATTERNS)
        if extra_scheme_patterns:
            self.patterns.update(extra_scheme_patterns)

    def classify(self, ocr_text: str, filename: str = "") -> ClassificationResult:
        corpus = f"{ocr_text or ''} {filename or ''}".lower()
        if not corpus.strip():
            return ClassificationResult("Unclassified Document", 0.0, [])

        best_type = "Other Scheme-Specific Document"
        best_hits: List[str] = []

        for doc_type, keywords in self.patterns.items():
            hits = [kw for kw in keywords if kw in corpus]
            if len(hits) > len(best_hits):
                best_type = doc_type
                best_hits = hits

        if not best_hits:
            return ClassificationResult("Other Scheme-Specific Document", 0.2, [])

        # Simple interpretable confidence scaled up to 0.95 (never 1.0 — human verifies)
        confidence = round(min(0.95, 0.35 + 0.15 * len(best_hits)), 2)
        return ClassificationResult(
            document_type=best_type,
            confidence=confidence,
            matched_keywords=best_hits,
        )
