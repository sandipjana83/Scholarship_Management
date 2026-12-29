from rest_framework import serializers
from .models import StudentProfile


class StudentProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = StudentProfile
        fields = (
            "id",
            "full_name",
            "email",
            "date_of_birth",
            "gender",
            "category",
            "tribe_name",
            "domicile_state",
            "district",
            "address",
            "annual_family_income_inr",
            "highest_qualification",
            "qualifying_percentage",
            "university_name",
            "bank_account_last4",
            "ifsc_code",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")
