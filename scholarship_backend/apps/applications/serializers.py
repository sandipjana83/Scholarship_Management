from rest_framework import serializers
from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    scheme_code = serializers.CharField(source="scheme.code", read_only=True)
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)

    class Meta:
        model = Application
        fields = (
            "id",
            "tracking_code",
            "student",
            "student_name",
            "scheme",
            "scheme_code",
            "status",
            "scheme_specific_data",
            "submitted_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "tracking_code", "student", "status", "submitted_at", "created_at", "updated_at")
