from django.contrib import admin
from .models import StudentProfile

@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "tribe_name", "domicile_state", "annual_family_income_inr")
    search_fields = ("user__email", "user__full_name", "tribe_name")
