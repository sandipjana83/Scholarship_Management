from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    EligibilityRuleCreateView,
    ScholarshipSchemeViewSet,
    SchemeDocumentRequirementCreateView,
)

router = DefaultRouter()
router.register("", ScholarshipSchemeViewSet, basename="schemes")

urlpatterns = [
    path("", include(router.urls)),
    path(
        "<uuid:scheme_id>/document-requirements/",
        SchemeDocumentRequirementCreateView.as_view(),
        name="scheme-doc-requirements",
    ),
    path(
        "<uuid:scheme_id>/eligibility-rules/",
        EligibilityRuleCreateView.as_view(),
        name="scheme-eligibility-rules",
    ),
]
