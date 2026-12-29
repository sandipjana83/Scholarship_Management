from rest_framework import generics, status
from rest_framework.response import Response

from apps.applications.models import Application
from core.permissions import IsSelectionCommittee
from .models import SelectionRecord
from .serializers import SelectionRecordSerializer
from .services import record_selection_decision


class SelectionListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsSelectionCommittee]
    queryset = SelectionRecord.objects.select_related("application__student__user", "committee_member").all()
    serializer_class = SelectionRecordSerializer
    filterset_fields = ("outcome", "application__scheme__code")
    ordering_fields = ("merit_score", "merit_rank")

    def create(self, request, *args, **kwargs):
        app = generics.get_object_or_404(Application, id=request.data.get("application"))
        record = record_selection_decision(
            application=app,
            committee_member=request.user,
            merit_score=request.data.get("merit_score"),
            outcome=request.data.get("outcome"),
            remarks=request.data.get("remarks", ""),
            request=request,
        )
        return Response(SelectionRecordSerializer(record).data, status=status.HTTP_201_CREATED)
