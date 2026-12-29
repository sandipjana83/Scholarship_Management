"""Step 9: Django REST API Views for OCR Trigger & Authorized Officer Review."""

from django.apps import apps
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsOfficial
from .models import DocumentIntelligenceReport
from .serializers import (
    DocumentIntelligenceReportSerializer,
    OfficerDecisionSerializer,
)
from .services.pipeline import DocumentIntelligencePipeline
from .services.validators import DocumentValidationError, validate_uploaded_document


def _get_document_model():
    return apps.get_model("documents", "ApplicationDocument")


def _extract_application_context(doc) -> dict:
    app = getattr(doc, "application", None)
    student = getattr(app, "student", None)
    user = getattr(student, "user", student)
    profile = getattr(user, "student_profile", student)
    return {
        "full_name": getattr(user, "full_name", ""),
        "university_name": getattr(profile, "university_name", ""),
        "qualifying_percentage": getattr(profile, "qualifying_percentage", None),
        "expected_document_type": getattr(doc, "doc_label", "") or getattr(doc, "document_type", ""),
    }


class DocumentAnalyzeView(APIView):
    """Triggers Step 1-8 AI OCR analysis on an uploaded ApplicationDocument."""

    permission_classes = [IsAuthenticated]

    def post(self, request, document_id):
        DocumentModel = _get_document_model()
        doc = get_object_or_404(DocumentModel.objects.select_related("application"), id=document_id)

        file_field = getattr(doc, "file", None)
        if not file_field:
            return Response(
                {"detail": "No file attached to this document record."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with file_field.open("rb") as fh:
                validate_uploaded_document(fh, file_field.name)
        except DocumentValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        pipeline = DocumentIntelligencePipeline()
        result = pipeline.analyze_file(
            file_path=file_field.path,
            filename=file_field.name,
            application_data=_extract_application_context(doc),
        )

        report, _ = DocumentIntelligenceReport.objects.update_or_create(
            document=doc,
            defaults={
                "detected_document_type": result["document_type"],
                "ocr_engine": result["ocr_engine"],
                "processing_status": result["ocr_status"],
                "ocr_confidence": result["ocr_confidence"],
                "extracted_text": result["extracted_text"],
                "extracted_fields": result["extracted_fields"],
                "potential_issues": result["potential_issues"],
                "review_status": result["review_status"],
            },
        )
        return Response(
            DocumentIntelligenceReportSerializer(report).data,
            status=status.HTTP_200_OK,
        )


class AdminReviewQueueView(generics.ListAPIView):
    """Admin/Officer queue listing documents needing human verification."""

    permission_classes = [IsOfficial]
    serializer_class = DocumentIntelligenceReportSerializer
    queryset = DocumentIntelligenceReport.objects.select_related("document", "reviewed_by").all()


class AdminOfficerDecisionView(APIView):
    """Authorized officer approves, rejects, or requests resubmission (final authority)."""

    permission_classes = [IsOfficial]

    def post(self, request, report_id):
        report = get_object_or_404(
            DocumentIntelligenceReport.objects.select_related("document"), id=report_id
        )
        serializer = OfficerDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        decision = serializer.validated_data["decision"]
        remarks = serializer.validated_data["remarks"]

        report.review_status = decision
        report.officer_remarks = remarks
        report.reviewed_by = request.user
        report.reviewed_at = timezone.now()
        report.save(
            update_fields=["review_status", "officer_remarks", "reviewed_by", "reviewed_at", "updated_at"]
        )

        # Sync authoritative human decision back to ApplicationDocument
        doc = report.document
        status_map = {
            "approved": "VERIFIED",
            "rejected": "REJECTED",
            "resubmission_requested": "DEFICIENCY_RAISED",
        }
        if hasattr(doc, "verification_status"):
            doc.verification_status = status_map[decision]
            doc.save(update_fields=["verification_status", "updated_at"])

        return Response(
            DocumentIntelligenceReportSerializer(report).data,
            status=status.HTTP_200_OK,
        )
