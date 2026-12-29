"""Step 9: DRF Serializers for Document Analysis & Admin Officer Review."""

from rest_framework import serializers
from .models import DocumentIntelligenceReport


class DocumentIntelligenceReportSerializer(serializers.ModelSerializer):
    document_id = serializers.UUIDField(source="document.id", read_only=True)
    reviewed_by_name = serializers.CharField(
        source="reviewed_by.full_name", read_only=True, default=""
    )

    class Meta:
        model = DocumentIntelligenceReport
        fields = (
            "id",
            "document_id",
            "detected_document_type",
            "ocr_engine",
            "processing_status",
            "ocr_confidence",
            "extracted_text",
            "extracted_fields",
            "potential_issues",
            "review_status",
            "reviewed_by_name",
            "officer_remarks",
            "reviewed_at",
            "created_at",
            "updated_at",
        )


class OfficerDecisionSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(
        choices=[
            ("approved", "Approve Verification"),
            ("rejected", "Reject Verification"),
            ("resubmission_requested", "Request Document Resubmission"),
        ]
    )
    remarks = serializers.CharField(required=False, allow_blank=True, default="")
