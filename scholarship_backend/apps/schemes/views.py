from rest_framework import generics, permissions, viewsets

from apps.audit_logs.services import log_action
from core.permissions import IsSchemeAdmin
from .models import EligibilityRule, ScholarshipScheme, SchemeDocumentRequirement
from .serializers import (
    EligibilityRuleSerializer,
    ScholarshipSchemeSerializer,
    SchemeDocumentRequirementSerializer,
)


class ScholarshipSchemeViewSet(viewsets.ModelViewSet):
    queryset = ScholarshipScheme.objects.prefetch_related(
        "document_requirements", "eligibility_rules"
    ).all()
    serializer_class = ScholarshipSchemeSerializer
    filterset_fields = ("code", "academic_year", "is_active", "is_demo_config")
    search_fields = ("code", "name", "description")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.IsAuthenticated()]
        return [IsSchemeAdmin()]

    def perform_create(self, serializer):
        scheme = serializer.save()
        log_action(
            actor=self.request.user,
            action="SCHEME_CREATED",
            entity_type="ScholarshipScheme",
            entity_id=str(scheme.id),
            details={"code": scheme.code, "is_demo_config": scheme.is_demo_config},
            request=self.request,
        )


class SchemeDocumentRequirementCreateView(generics.ListCreateAPIView):
    serializer_class = SchemeDocumentRequirementSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.IsAuthenticated()]
        return [IsSchemeAdmin()]

    def get_queryset(self):
        return SchemeDocumentRequirement.objects.filter(scheme_id=self.kwargs["scheme_id"])

    def perform_create(self, serializer):
        serializer.save(scheme_id=self.kwargs["scheme_id"])


class EligibilityRuleCreateView(generics.ListCreateAPIView):
    serializer_class = EligibilityRuleSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.IsAuthenticated()]
        return [IsSchemeAdmin()]

    def get_queryset(self):
        return EligibilityRule.objects.filter(scheme_id=self.kwargs["scheme_id"])

    def perform_create(self, serializer):
        rule = serializer.save(scheme_id=self.kwargs["scheme_id"])
        log_action(
            actor=self.request.user,
            action="ELIGIBILITY_RULE_CREATED",
            entity_type="EligibilityRule",
            entity_id=str(rule.id),
            details={"field_key": rule.field_key, "operator": rule.operator},
            request=self.request,
        )
