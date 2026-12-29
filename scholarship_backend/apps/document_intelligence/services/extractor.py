"""Step 5: Structured Information Extraction from OCR text."""

import re
from typing import Any, Dict, List, Optional


class InformationExtractor:
    """Extracts structured scholarship fields from OCR text using targeted patterns."""

    NAME_PATTERNS = [
        r"(?:candidate|applicant|student)[ \t]*name[ \t]*[:\-][ \t]*([A-Za-z][A-Za-z \.]{2,60})",
        r"(?:certify that|certified that)[ \t]+(?:shri|smt|kumari|mr\.?|ms\.?|dr\.?)?[ \t]*([A-Za-z][A-Za-z \.]{2,60}?)(?:[ \t]+(?:son|daughter|s/o|d/o|w/o|bearing)|,|\n)",
        r"(?:^|\n)name[ \t]*[:\-][ \t]*([A-Za-z][A-Za-z \.]{2,60})",
    ]

    CERT_NO_PATTERNS = [
        r"(?:certificate|cert|registration|serial|ref|reference)\s*(?:no\.?|number|#)\s*[:\-]\s*([A-Z0-9/\-]{4,35})",
        r"\b(ST/[A-Z]{2}/\d{4}/\d{3,10})\b",
    ]

    INSTITUTION_PATTERNS = [
        r"(?:university|institute|college)[ \t]*[:\-][ \t]*([A-Za-z0-9 ,&\.\-]{4,100})",
        r"\b([A-Z][A-Za-z &]+(?:University|Institute of Technology|College))\b",
    ]

    QUALIFICATION_PATTERNS = [
        r"\b(Ph\.?\s*D\.?|M\.?\s*Phil\.?|M\.?\s*Tech\.?|M\.?\s*Sc\.?|M\.?\s*A\.?|B\.?\s*Tech\.?|B\.?\s*Sc\.?|Master of [A-Za-z\s]{2,30}|Bachelor of [A-Za-z\s]{2,30})\b"
    ]

    PERCENTAGE_PATTERNS = [
        r"(?:percentage|marks\s*obtained|aggregate)\s*[:\-]?\s*(\d{2}(?:\.\d{1,2})?)\s*%?",
        r"\b(\d{2}(?:\.\d{1,2})?)\s*%",
    ]

    CGPA_PATTERNS = [
        r"(?:cgpa|sgpa|gpa)\s*[:\-]?\s*(\d(?:\.\d{1,2})?)",
    ]

    INCOME_PATTERNS = [
        r"(?:annual\s*(?:family\s*)?income)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]{4,12})",
    ]

    DATE_PATTERN = r"\b(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}|\d{4}[/\-]\d{1,2}[/\-]\d{1,2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b"
    ACADEMIC_YEAR_PATTERN = r"\b(20\d{2}\s*[-–]\s*(?:20)?\d{2})\b"

    def _first_match(self, patterns: List[str], text: str) -> Optional[str]:
        for pattern in patterns:
            match = re.search(pattern, text, flags=re.IGNORECASE)
            if match:
                val = re.sub(r"\s+", " ", match.group(1)).strip(" .,:;-")
                if val:
                    return val
        return None

    def extract(
        self,
        ocr_text: str,
        document_type: str = "",
        custom_field_patterns: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        text = ocr_text or ""
        fields: Dict[str, Any] = {}

        name = self._first_match(self.NAME_PATTERNS, text)
        if name:
            fields["name"] = name

        cert_no = self._first_match(self.CERT_NO_PATTERNS, text)
        if cert_no:
            fields["certificate_number"] = cert_no

        institution = self._first_match(self.INSTITUTION_PATTERNS, text)
        if institution:
            fields["institution"] = institution

        qualification = self._first_match(self.QUALIFICATION_PATTERNS, text)
        if qualification:
            fields["qualification"] = qualification

        percentage = self._first_match(self.PERCENTAGE_PATTERNS, text)
        if percentage:
            fields["percentage"] = float(percentage)

        cgpa = self._first_match(self.CGPA_PATTERNS, text)
        if cgpa:
            fields["cgpa"] = float(cgpa)

        income = self._first_match(self.INCOME_PATTERNS, text)
        if income:
            fields["annual_income_inr"] = int(income.replace(",", ""))

        dates = re.findall(self.DATE_PATTERN, text, flags=re.IGNORECASE)
        if dates:
            fields["dates_found"] = list(dict.fromkeys(dates))[:5]

        acad_year = re.search(self.ACADEMIC_YEAR_PATTERN, text)
        if acad_year:
            fields["academic_year"] = acad_year.group(1).replace(" ", "")

        # Scheme-specific configurable regex extraction
        for field_name, pattern in (custom_field_patterns or {}).items():
            val = self._first_match([pattern], text)
            if val:
                fields[field_name] = val

        return fields
