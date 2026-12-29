from django.urls import path
from .views import (
    ApplicationScrutinyDecisionView,
    DeficiencyListCreateView,
    DeficiencyResubmitView,
    DocumentVerifyView,
    DeficiencyResolveView,
)

urlpatterns = [
    path("documents/<uuid:document_id>/verify/", DocumentVerifyView.as_view(), name="verify-document"),
    path("applications/<uuid:application_id>/decision/", ApplicationScrutinyDecisionView.as_view(), name="scrutiny-decision"),
    path("deficiencies/", DeficiencyListCreateView.as_view(), name="deficiency-list-create"),
    path("deficiencies/<uuid:pk>/resubmit/", DeficiencyResubmitView.as_view(), name="deficiency-resubmit"),
    path("deficiencies/<uuid:pk>/resolve/", DeficiencyResolveView.as_view(), name="deficiency-resolve"),
]
