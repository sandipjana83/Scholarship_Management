from rest_framework import serializers
from .models import SelectionRecord


class SelectionRecordSerializer(serializers.ModelSerializer):
    tracking_code = serializers.CharField(source="application.tracking_code", read_only=True)
    student_name = serializers.CharField(source="application.student.user.full_name", read_only=True)

    class Meta:
        model = SelectionRecord
        fields = (
            "id",
            "application",
            "tracking_code",
            "student_name",
            "committee_member",
            "merit_score",
            "merit_rank",
            "outcome",
            "remarks",
            "updated_at",
        )
        read_only_fields = ("id", "committee_member", "updated_at")
