from django.conf import settings
from django.db import models
from core.models import TimeStampedUUIDModel


class StudentProfile(TimeStampedUUIDModel):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, blank=True, default="")
    category = models.CharField(max_length=20, default="ST")
    tribe_name = models.CharField(max_length=120, blank=True, default="")
    domicile_state = models.CharField(max_length=80, blank=True, default="", db_index=True)
    district = models.CharField(max_length=80, blank=True, default="")
    address = models.TextField(blank=True, default="")
    annual_family_income_inr = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    highest_qualification = models.CharField(max_length=80, blank=True, default="")
    qualifying_percentage = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    university_name = models.CharField(max_length=200, blank=True, default="")
    # Sensitive financial identifiers stored masked/optional for DBT readiness
    bank_account_last4 = models.CharField(max_length=4, blank=True, default="")
    ifsc_code = models.CharField(max_length=15, blank=True, default="")

    class Meta:
        db_table = "student_profiles"

    def __str__(self):
        return f"{self.user.full_name} ({self.tribe_name}, {self.domicile_state})"