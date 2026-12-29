from rest_framework import generics, status
from rest_framework.response import Response

from apps.applications.models import Application
from core.permissions import IsApplicationOwnerOrOfficial, IsSchemeAdmin
from .models import FellowshipRecord
from .serializers import FellowshipRecordSerializer
from .services import activate_fellowship

import uuid
from django.utils import timezone

from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from core.permissions import IsOfficial



class FellowshipListCreateView(generics.ListCreateAPIView):
    serializer_class = FellowshipRecordSerializer
    filterset_fields = ("status",)

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsSchemeAdmin()]
        return [IsApplicationOwnerOrOfficial()]

    def get_queryset(self):
        qs = FellowshipRecord.objects.select_related("application__student__user").all()
        if self.request.user.role == "STUDENT":
            return qs.filter(application__student__user=self.request.user)
        return qs

    def create(self, request, *args, **kwargs):
        app = generics.get_object_or_404(Application, id=request.data.get("application"))
        payload = {
            "institution_name": request.data.get("institution_name"),
            "start_date": request.data.get("start_date"),
            "expected_end_date": request.data.get("expected_end_date"),
            "monthly_stipend_inr": request.data.get("monthly_stipend_inr"),
        }
        record = activate_fellowship(app, request.user, payload, request=request)
        return Response(FellowshipRecordSerializer(record).data, status=status.HTTP_201_CREATED)

class FellowshipDisbursementView(APIView):
    permission_classes = [IsOfficial]

    def post(self, request, pk):
        fellowship = generics.get_object_or_404(FellowshipRecord, pk=pk)

        quarter = str(request.data.get("quarter", "")).strip()
        reference = str(request.data.get("reference", "")).strip()
        raw_amount = request.data.get("amount")

        try:
            amount = float(raw_amount)
        except (TypeError, ValueError):
            amount = 0

        if not quarter or not reference or amount <= 0:
            raise ValidationError("Valid quarter, positive amount, and DBT reference are required.")

        history = list(fellowship.disbursement_history or [])
        entry = {
            "id": str(uuid.uuid4()),
            "quarter": quarter,
            "amount": amount,
            "reference": reference,
            "status": "DISBURSED",
            "date": timezone.localdate().isoformat(),
            "logged_by": request.user.email,
        }
        history.insert(0, entry)
        fellowship.disbursement_history = history
        fellowship.save()

        return Response(FellowshipRecordSerializer(fellowship).data, status=status.HTTP_201_CREATED)