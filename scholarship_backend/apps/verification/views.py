from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.applications.models import Application
from apps.applications.serializers import ApplicationSerializer
from apps.documents.models import ApplicationDocument
from core.permissions import IsApplicationOwnerOrOfficial, IsStudent, IsVerificationOfficer
from .models import Deficiency, DocumentVerification
from .serializers import DeficiencySerializer, DocumentVerificationSerializer
from .services import (
    finalize_application_scrutiny,
    raise_deficiency,
    record_document_verification,
    resubmit_deficient_document,
)


class DocumentVerifyView(APIView):
    permission_classes = [IsVerificationOfficer]

    def post(self, request, document_id):
        doc = generics.get_object_or_404(ApplicationDocument, id=document_id)
        decision = request.data.get("decision")
        remarks = request.data.get("remarks", "")
        if decision not in DocumentVerification.Decision.values:
            raise ValidationError("Invalid verification decision.")
        rec = record_document_verification(doc, request.user, decision, remarks, request=request)
        return Response(DocumentVerificationSerializer(rec).data, status=status.HTTP_201_CREATED)


class ApplicationScrutinyDecisionView(APIView):
    permission_classes = [IsVerificationOfficer]

    def post(self, request, application_id):
        app = generics.get_object_or_404(Application, id=application_id)
        decision = request.data.get("decision")
        updated = finalize_application_scrutiny(app, request.user, decision, request=request)
        return Response(ApplicationSerializer(updated).data)


class DeficiencyListCreateView(generics.ListCreateAPIView):
    serializer_class = DeficiencySerializer
    filterset_fields = ("status", "application")

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsVerificationOfficer()]
        return [IsApplicationOwnerOrOfficial()]

    def get_queryset(self):
        qs = Deficiency.objects.select_related("application__student__user", "raised_by").all()
        if self.request.user.role == "STUDENT":
            return qs.filter(application__student__user=self.request.user)
        return qs

    def create(self, request, *args, **kwargs):
        app = generics.get_object_or_404(Application, id=request.data.get("application"))
        doc = None
        if request.data.get("document"):
            doc = generics.get_object_or_404(ApplicationDocument, id=request.data["document"], application=app)
        deficiency = raise_deficiency(
            application=app,
            officer=request.user,
            reason=request.data.get("reason", ""),
            document=doc,
            due_date=request.data.get("due_date"),
            request=request,
        )
        return Response(DeficiencySerializer(deficiency).data, status=status.HTTP_201_CREATED)


class DeficiencyResubmitView(APIView):
    permission_classes = [IsStudent]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        deficiency = generics.get_object_or_404(
            Deficiency.objects.select_related("application__student", "document__requirement"),
            pk=pk,
            application__student__user=request.user,
        )
        uploaded_file = request.FILES.get("file")
        if not uploaded_file:
            raise ValidationError("A corrected document file is required.")
        updated = resubmit_deficient_document(deficiency, request.user, uploaded_file, request=request)
        return Response(DeficiencySerializer(updated).data)

class DeficiencyResolveView(APIView):
    permission_classes = [IsVerificationOfficer]

    def post(self, request, pk):
        deficiency = generics.get_object_or_404(Deficiency, pk=pk)
        deficiency.status = "RESOLVED"
        deficiency.save(update_fields=["status", "updated_at"])
        return Response(DeficiencySerializer(deficiency).data, status=status.HTTP_200_OK)