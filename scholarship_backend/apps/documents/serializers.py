from rest_framework import serializers
from .models import ApplicationDocument, OCRResult


class OCRResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = OCRResult
        fields = (
            "id",
            "document",
            "status",
            "ocr_engine",
            "detected_document_type",
            "extracted_fields",
            "missing_fields",
            "inconsistencies",
            "confidence_score",
            "raw_text",
            "advisory_notice",
            "updated_at",
        )


class ApplicationDocumentSerializer(serializers.ModelSerializer):
    tracking_code = serializers.CharField(source="application.tracking_code", read_only=True)
    student_name = serializers.CharField(source="application.student.user.full_name", read_only=True)
    doc_code = serializers.CharField(source="requirement.doc_code", read_only=True)
    doc_label = serializers.CharField(source="requirement.label", read_only=True)
    file_name = serializers.CharField(source="original_filename", read_only=True)
    verification_status = serializers.SerializerMethodField()
    officer_remarks = serializers.SerializerMethodField()
    ocr_result = serializers.SerializerMethodField()

    class Meta:
        model = ApplicationDocument
        fields = (
            "id",
            "application",
            "tracking_code",
            "student_name",
            "requirement",
            "doc_code",
            "doc_label",
            "original_filename",
            "file_name",
            "file_size_bytes",
            "sha256_hash",
            "version",
            "is_latest",
            "verification_status",
            "officer_remarks",
            "ocr_result",
            "created_at",
        )
        read_only_fields = (
            "id",
            "original_filename",
            "file_size_bytes",
            "sha256_hash",
            "version",
            "is_latest",
            "created_at",
        )

    def _latest_verification(self, obj):
        for rel in ("verifications", "verification_records", "document_verifications"):
            mgr = getattr(obj, rel, None)
            if mgr is not None and hasattr(mgr, "order_by"):
                return mgr.order_by("-created_at").first()
        return getattr(obj, "verification", None)

    def get_verification_status(self, obj):
        direct = getattr(obj, "verification_status", None)
        if direct:
            return direct
        latest = self._latest_verification(obj)
        return getattr(latest, "decision", None) or getattr(latest, "status", None) or "PENDING"

    def get_officer_remarks(self, obj):
        direct = getattr(obj, "officer_remarks", None)
        if direct:
            return direct
        latest = self._latest_verification(obj)
        return getattr(latest, "remarks", None) or getattr(latest, "officer_remarks", None) or ""

    def get_ocr_result(self, obj):
        try:
            ocr = obj.ocr_result
        except Exception:
            return None
        return OCRResultSerializer(ocr).data if ocr else None