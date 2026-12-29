from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ApplicationAssessmentHistoryView,
    EligibilityAssessmentDetailView,
    EligibilityRuleGroupViewSet,
    EligibilityRuleSetViewSet,
    EligibilityRuleViewSet,
    RunEligibilityAssessmentView,
)

router = DefaultRouter()
router.register("rule-sets", EligibilityRuleSetViewSet, basename="eligibility-ruleset")
router.register("groups", EligibilityRuleGroupViewSet, basename="eligibility-group")
router.register("rules", EligibilityRuleViewSet, basename="eligibility-rule")

urlpatterns = [
    path("", include(router.urls)),
    path(
        "applications/<uuid:application_id>/assess/",
        RunEligibilityAssessmentView.as_view(),
        name="eligibility-assess-application",
    ),
    path(
        "applications/<uuid:application_id>/assessments/",
        ApplicationAssessmentHistoryView.as_view(),
        name="eligibility-application-history",
    ),
    path(
        "assessments/<uuid:pk>/",
        EligibilityAssessmentDetailView.as_view(),
        name="eligibility-assessment-detail",
    ),
]
