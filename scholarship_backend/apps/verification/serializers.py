from rest_framework import serializers
from .models import Deficiency, DocumentVerification


class DocumentVerificationSerializer(serializers.ModelSerializer):
    officer_email = serializers.EmailField(source="officer.email", read_only=True)

    class Meta:
        model = DocumentVerification
        fields = ("id", "document", "officer", "officer_email", "decision", "remarks", "created_at")
        read_only_fields = ("id", "officer", "created_at")


class DeficiencySerializer(serializers.ModelSerializer):
    raised_by_email = serializers.EmailField(source="raised_by.email", read_only=True)
    tracking_code = serializers.CharField(source="application.tracking_code", read_only=True)
    student_name = serializers.CharField(source="application.student.user.full_name", read_only=True)
    doc_label = serializers.SerializerMethodField()
    resubmitted_filename = serializers.SerializerMethodField()

    class Meta:
        model = Deficiency
        fields = (
            "id",
            "application",
            "tracking_code",
            "student_name",
            "document",
            "doc_label",
            "raised_by",
            "raised_by_email",
            "reason",
            "ai_explanation_draft",
            "due_date",
            "status",
            "resubmitted_document",
            "resubmitted_filename",
            "created_at",
        )
        read_only_fields = ("id", "raised_by", "status", "resubmitted_document", "created_at")

    def get_doc_label(self, obj):
        if obj.document and getattr(obj.document, "requirement", None):
            return obj.document.requirement.label
        return "Application-level"

    def get_resubmitted_filename(self, obj):
        if obj.resubmitted_document:
            return getattr(obj.resubmitted_document, "original_filename", "Resubmitted file")
        return ""