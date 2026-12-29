from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.applications.models import Application
from core.permissions import IsApplicationOwnerOrOfficial, IsOfficial
from .engine import DocumentState, EvaluationContext
from .models import (
    EligibilityAssessment,
    EligibilityRule,
    EligibilityRuleGroup,
    EligibilityRuleSet,
)
from .serializers import (
    DryRunAssessmentInputSerializer,
    EligibilityAssessmentSerializer,
    EligibilityRuleGroupSerializer,
    EligibilityRuleSerializer,
    EligibilityRuleSetSerializer,
)
from .services import dry_run_rule_set, evaluate_application_eligibility


class EligibilityRuleSetViewSet(viewsets.ModelViewSet):
    """CRUD for scheme-specific eligibility rule sets (authorized officials/admins only)."""
    queryset = EligibilityRuleSet.objects.select_related("scheme", "created_by").prefetch_related(
        "groups", "rules"
    )
    serializer_class = EligibilityRuleSetSerializer
    permission_classes = [IsOfficial]
    filterset_fields = ("scheme", "scheme__code", "is_active", "is_demonstration_data")
    search_fields = ("name", "scheme__code", "scheme__name")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"], url_path="dry-run")
    def dry_run(self, request, pk=None):
        """Simulate rule evaluation against a sample payload without persisting history."""
        rule_set = self.get_object()
        payload = DryRunAssessmentInputSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        docs = {}
        for item in payload.validated_data.get("documents", []):
            code = str(item.get("doc_code", "")).strip().upper()
            if code:
                docs[code] = DocumentState(
                    doc_code=code,
                    uploaded=bool(item.get("uploaded", True)),
                    verification_status=str(item.get("verification_status", "PENDING")).upper(),
                    file_name=str(item.get("file_name", "")),
                )

        ctx = EvaluationContext(
            application_id="dry-run",
            data=payload.validated_data["data"],
            documents=docs,
        )
        outcome = dry_run_rule_set(rule_set, ctx)
        return Response(outcome.to_dict(), status=status.HTTP_200_OK)


class EligibilityRuleGroupViewSet(viewsets.ModelViewSet):
    """CRUD for nested AND/OR condition groups."""
    queryset = EligibilityRuleGroup.objects.select_related("rule_set", "parent_group").prefetch_related("rules")
    serializer_class = EligibilityRuleGroupSerializer
    permission_classes = [IsOfficial]
    filterset_fields = ("rule_set", "logic_operator", "is_active")


class EligibilityRuleViewSet(viewsets.ModelViewSet):
    """CRUD for individual eligibility rules."""
    queryset = EligibilityRule.objects.select_related("rule_set", "group")
    serializer_class = EligibilityRuleSerializer
    permission_classes = [IsOfficial]
    filterset_fields = ("rule_set", "group", "rule_type", "operator", "is_active")
    search_fields = ("code", "name", "field_path")


class RunEligibilityAssessmentView(APIView):
    """
    POST /api/v1/eligibility/applications/<application_id>/assess/
    Triggers a new eligibility assessment and stores an immutable history record.
    """
    permission_classes = [IsAuthenticated, IsOfficial]

    def post(self, request, application_id):
        application = generics.get_object_or_404(
            Application.objects.select_related("student__user", "scheme"),
            pk=application_id,
        )
        rule_set_id = request.data.get("rule_set_id")
        rule_set = None
        if rule_set_id:
            rule_set = generics.get_object_or_404(
                EligibilityRuleSet, pk=rule_set_id, scheme=application.scheme
            )

        assessment = evaluate_application_eligibility(
            application=application,
            actor=request.user,
            rule_set=rule_set,
            request=request,
        )
        return Response(
            EligibilityAssessmentSerializer(assessment).data,
            status=status.HTTP_201_CREATED,
        )


class ApplicationAssessmentHistoryView(generics.ListAPIView):
    """
    GET /api/v1/eligibility/applications/<application_id>/assessments/
    Lists the complete immutable assessment history for an application.
    """
    serializer_class = EligibilityAssessmentSerializer
    permission_classes = [IsAuthenticated, IsApplicationOwnerOrOfficial]

    def get_queryset(self):
        application = generics.get_object_or_404(Application, pk=self.kwargs["application_id"])
        self.check_object_permissions(self.request, application)
        return (
            EligibilityAssessment.objects.filter(application=application)
            .select_related("application__scheme", "assessed_by", "rule_set")
            .prefetch_related("condition_results")
            .order_by("-assessment_version", "-created_at")
        )


class EligibilityAssessmentDetailView(generics.RetrieveAPIView):
    """GET /api/v1/eligibility/assessments/<pk>/"""
    serializer_class = EligibilityAssessmentSerializer
    permission_classes = [IsAuthenticated, IsApplicationOwnerOrOfficial]
    queryset = EligibilityAssessment.objects.select_related(
        "application__student__user", "application__scheme", "assessed_by", "rule_set"
    ).prefetch_related("condition_results")

    def get_object(self):
        obj = super().get_object()
        self.check_object_permissions(self.request, obj.application)
        return obj
