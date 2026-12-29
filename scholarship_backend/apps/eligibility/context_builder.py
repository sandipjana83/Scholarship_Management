"""Builds an EvaluationContext from a Django Application, StudentProfile, and Documents."""

from __future__ import annotations

from datetime import date
from typing import Dict

from apps.documents.models import ApplicationDocument
from .engine import DocumentState, EvaluationContext


def _compute_age_years(dob: date | None, ref_date: date) -> int | None:
    if not dob:
        return None
    years = ref_date.year - dob.year
    if (ref_date.month, ref_date.day) < (dob.month, dob.day):
        years -= 1
    return years


def build_application_context(application, reference_date: date | None = None) -> EvaluationContext:
    ref_date = reference_date or date.today()
    student = application.student
    user = student.user

    dob = getattr(student, "date_of_birth", None)
    data = {
        "student": {
            "full_name": getattr(user, "full_name", ""),
            "email": getattr(user, "email", ""),
            "date_of_birth": dob.isoformat() if dob else None,
            "age_years": _compute_age_years(dob, ref_date),
            "gender": getattr(student, "gender", None),
            "category": getattr(student, "category", None),
            "tribe_name": getattr(student, "tribe_name", None),
            "domicile_state": getattr(student, "domicile_state", None),
            "district": getattr(student, "district", None),
            "annual_family_income_inr": getattr(student, "annual_family_income_inr", None),
            "highest_qualification": getattr(student, "highest_qualification", None),
            "qualifying_percentage": getattr(student, "qualifying_percentage", None),
            "university_name": getattr(student, "university_name", None),
        },
        "application": {
            "id": str(application.id),
            "tracking_code": getattr(application, "tracking_code", ""),
            "status": getattr(application, "status", ""),
            "scheme_code": getattr(application.scheme, "code", ""),
            "submitted_at": (
                application.submitted_at.date().isoformat()
                if getattr(application, "submitted_at", None)
                else None
            ),
        },
        "scheme_specific_data": dict(getattr(application, "scheme_specific_data", None) or {}),
    }

    docs_map: Dict[str, DocumentState] = {}
    docs_qs = ApplicationDocument.objects.filter(application=application).select_related("requirement")
    for doc in docs_qs:
        req = getattr(doc, "requirement", None)
        doc_code = (
            getattr(req, "doc_code", None)
            or getattr(req, "code", None)
            or getattr(req, "name", None)
            or ""
        )
        if not doc_code:
            continue
        norm_code = str(doc_code).strip().upper()
        v_status = (
            getattr(doc, "verification_status", None)
            or getattr(doc, "status", None)
            or "PENDING"
        )
        docs_map[norm_code] = DocumentState(
            doc_code=norm_code,
            uploaded=True,
            verification_status=str(v_status).upper(),
            file_name=getattr(doc, "original_filename", "") or "",
        )

    return EvaluationContext(
        application_id=str(application.id),
        data=data,
        documents=docs_map,
        reference_date=ref_date,
    )
