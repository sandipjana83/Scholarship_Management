from django.urls import path
from .views import DocumentDownloadView, DocumentUploadView, OCRResultDetailView, TriggerOCRView, DocumentListView

urlpatterns = [
    path("upload/", DocumentUploadView.as_view(), name="document-upload"),
    path("<uuid:pk>/download/", DocumentDownloadView.as_view(), name="document-download"),
    path("<uuid:pk>/ocr/", OCRResultDetailView.as_view(), name="document-ocr-result"),
    path("<uuid:pk>/ocr/trigger/", TriggerOCRView.as_view(), name="document-ocr-trigger"),
    path("", DocumentListView.as_view(), name="document-list"),
]
