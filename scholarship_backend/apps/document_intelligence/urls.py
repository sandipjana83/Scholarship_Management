from django.urls import path
from .views import (
    AdminOfficerDecisionView,
    AdminReviewQueueView,
    DocumentAnalyzeView,
)

urlpatterns = [
    path("documents/<uuid:document_id>/analyze/", DocumentAnalyzeView.as_view(), name="doc-analyze"),
    path("review-queue/", AdminReviewQueueView.as_view(), name="doc-review-queue"),
    path("reports/<uuid:report_id>/decision/", AdminOfficerDecisionView.as_view(), name="doc-officer-decision"),
]
