from django.db import transaction
from django.http import FileResponse
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from apps.applications.models import Application
from apps.schemes.models import SchemeDocumentRequirement
from core.permissions import IsApplicationOwnerOrOfficial, IsOfficial, IsStudent
from .models import ApplicationDocument, OCRResult
from .serializers import ApplicationDocumentSerializer, OCRResultSerializer
from .services import upload_application_document
from .tasks import process_document_ocr_task
import threading

class DocumentUploadView(APIView):
    permission_classes = [IsStudent]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        application_id = request.data.get("application")
        requirement_id = request.data.get("requirement")
        uploaded_file = request.FILES.get("file")
        if not all([application_id, requirement_id, uploaded_file]):
            raise ValidationError("application, requirement, and file are required.")

        application = generics.get_object_or_404(
            Application, id=application_id, student__user=request.user
        )
        requirement = generics.get_object_or_404(
            SchemeDocumentRequirement, id=requirement_id, scheme=application.scheme
        )

        doc = upload_application_document(application, requirement, uploaded_file)

        def _run_ocr_background():
            try:
                process_document_ocr_task(str(doc.id))
            except Exception as exc:
                print(f"[OCR Background Error] doc={doc.id}: {exc}")

        transaction.on_commit(
            lambda: threading.Thread(target=_run_ocr_background, daemon=True).start()
        )
        return Response(
            ApplicationDocumentSerializer(doc).data,
            status=status.HTTP_201_CREATED,
        )

class DocumentDownloadView(APIView):
    """Serves private documents only after RBAC & object-level ownership checks."""

    permission_classes = [IsApplicationOwnerOrOfficial]

    def get(self, request, pk):
        doc = generics.get_object_or_404(ApplicationDocument.objects.select_related("application__student"), pk=pk)
        self.check_object_permissions(request, doc)
        return FileResponse(doc.file.open("rb"), as_attachment=False, filename=doc.original_filename)


class TriggerOCRView(APIView):
    """Allows Verification Officers to manually re-trigger OCR processing."""

    permission_classes = [IsOfficial]

    def post(self, request, pk):
        doc = generics.get_object_or_404(ApplicationDocument, pk=pk)
        process_document_ocr_task.delay(str(doc.id))
        return Response({"detail": "OCR processing queued.", "document_id": str(doc.id)})


class OCRResultDetailView(generics.RetrieveAPIView):
    permission_classes = [IsOfficial]
    serializer_class = OCRResultSerializer

    def get_object(self):
        return generics.get_object_or_404(OCRResult, document_id=self.kwargs["pk"])

class DocumentListView(generics.ListAPIView):
    """Lists uploaded documents, optionally filtered by ?application_id=<uuid>."""

    permission_classes = [IsAuthenticated]
    serializer_class = ApplicationDocumentSerializer

    def get_queryset(self):
        qs = ApplicationDocument.objects.select_related("application").order_by("-created_at")
        if self.request.user.role == "STUDENT":
            qs = qs.filter(application__student__user=self.request.user)
        app_id = self.request.query_params.get("application_id")
        if app_id:
            qs = qs.filter(application_id=app_id)
        return qs