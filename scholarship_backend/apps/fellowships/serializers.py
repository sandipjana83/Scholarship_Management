from rest_framework import serializers
from .models import FellowshipRecord


class FellowshipRecordSerializer(serializers.ModelSerializer):
    tracking_code = serializers.CharField(source="application.tracking_code", read_only=True)
    student_name = serializers.CharField(source="application.student.user.full_name", read_only=True)
    scheme_code = serializers.CharField(source="application.scheme.code", read_only=True)

    class Meta:
        model = FellowshipRecord
        fields = (
            "id",
            "application",
            "tracking_code",
            "student_name",
            "scheme_code",
            "institution_name",
            "start_date",
            "expected_end_date",
            "monthly_stipend_inr",
            "status",
            "progress_reports",
            "disbursement_history",
            "created_at",
        )
        read_only_fields = ("id", "created_at")