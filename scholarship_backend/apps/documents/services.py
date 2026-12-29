import re
from difflib import SequenceMatcher
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.applications.models import Application
from core.validators import validate_uploaded_document
from .models import ApplicationDocument, OCRResult


@transaction.atomic
def upload_application_document(application: Application, requirement, uploaded_file) -> ApplicationDocument:
    """Validates, versions, and stores a student document privately, then creates a pending OCRResult."""
    if application.status not in (Application.Status.DRAFT, Application.Status.DEFICIENCY_RAISED):
        raise ValidationError("Documents can only be uploaded in DRAFT or DEFICIENCY_RAISED status.")

    try:
        sha256_hash = validate_uploaded_document(uploaded_file)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages if hasattr(exc, "messages") else str(exc))

    previous_qs = ApplicationDocument.objects.filter(
        application=application, requirement=requirement, is_latest=True
    )
    next_version = 1
    if previous_qs.exists():
        next_version = previous_qs.first().version + 1
        previous_qs.update(is_latest=False)

    doc = ApplicationDocument.objects.create(
        application=application,
        requirement=requirement,
        file=uploaded_file,
        original_filename=uploaded_file.name,
        file_size_bytes=uploaded_file.size,
        sha256_hash=sha256_hash,
        version=next_version,
        is_latest=True,
    )
    OCRResult.objects.create(document=doc, status=OCRResult.ProcessingStatus.PENDING)
    return doc


def _fuzzy_name_match(expected_name: str, raw_text: str, threshold: float = 0.78) -> tuple[bool, float]:
    expected = re.sub(r"\s+", " ", expected_name.strip().lower())
    if not expected or not raw_text:
        return False, 0.0
    if expected in raw_text.lower():
        return True, 1.0

    tokens = expected.split()
    best_ratio = 0.0
    for line in raw_text.splitlines():
        line_clean = re.sub(r"[^a-z\s]", " ", line.lower())
        line_clean = re.sub(r"\s+", " ", line_clean).strip()
        if not line_clean:
            continue
        if all(t in line_clean for t in tokens):
            return True, 0.95
        ratio = SequenceMatcher(None, expected, line_clean).ratio()
        best_ratio = max(best_ratio, ratio)
    return best_ratio >= threshold, round(best_ratio, 2)


def extract_fields_and_check_consistency(raw_text: str, document: ApplicationDocument) -> dict:
    """Extracts structured fields from OCR text and flags potential inconsistencies (advisory only)."""
    extracted = {}
    missing = []
    inconsistencies = []

    text_lower = raw_text.lower()
    student = document.application.student
    expected_name = (student.user.full_name or "").strip()

    if expected_name:
        matched, score = _fuzzy_name_match(expected_name, raw_text)
        if matched:
            extracted["applicant_name"] = expected_name
            extracted["name_match_score"] = score
        else:
            inconsistencies.append(
                f"Applicant name '{expected_name}' was not clearly matched in OCR text (best similarity {score})."
            )

    pct_match = re.search(r"(\d{2,3}(?:\.\d{1,2})?)\s*%", raw_text)
    if pct_match:
        extracted["percentage"] = float(pct_match.group(1))

    cgpa_match = re.search(r"(?:cgpa|sgpa|gpa)[\s:=-]*(\d(?:\.\d{1,2})?)", text_lower)
    if cgpa_match:
        extracted["cgpa"] = float(cgpa_match.group(1))

    income_match = re.search(r"(?:rs\.?|inr|₹|income[\s:=-]*)\s*([\d,]{4,12})", text_lower)
    if income_match:
        extracted["annual_income"] = income_match.group(1).replace(",", "")

    cert_match = re.search(
        r"(?:cert(?:ificate)?|ref|reg(?:istration)?)\s*(?:no\.?|number|#)?[\s:=-]*([A-Z0-9/\-]{5,30})",
        raw_text,
        re.IGNORECASE,
    )
    if cert_match:
        extracted["certificate_number"] = cert_match.group(1).strip()

    date_match = re.search(
        r"\b(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4}|\d{4}[/\-]\d{1,2}[/\-]\d{1,2})\b",
        raw_text,
    )
    if date_match:
        extracted["document_date"] = date_match.group(1)

    if re.search(r"\b(scheduled\s+tribe|s\.?t\.?)\b", text_lower):
        extracted["category"] = "ST"

    for req_field in (document.requirement.expected_ocr_fields or []):
        if req_field not in extracted:
            missing.append(req_field)

    return {
        "detected_document_type": document.requirement.doc_code,
        "extracted_fields": extracted,
        "missing_fields": missing,
        "inconsistencies": inconsistencies,
    }