from rest_framework import generics
from core.permissions import IsSchemeAdmin
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogListView(generics.ListAPIView):
    permission_classes = [IsSchemeAdmin]
    queryset = AuditLog.objects.select_related("actor").all()
    serializer_class = AuditLogSerializer
    filterset_fields = ("action", "entity_type")
    search_fields = ("entity_id", "actor__email", "action")
