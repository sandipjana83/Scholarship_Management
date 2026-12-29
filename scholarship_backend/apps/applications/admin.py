from django.contrib import admin
from .models import Application

@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("tracking_code", "student", "scheme", "status", "submitted_at")
    list_filter = ("status", "scheme")
    search_fields = ("tracking_code", "student__user__email")
