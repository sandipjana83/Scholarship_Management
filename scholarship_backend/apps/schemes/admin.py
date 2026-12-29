from django.contrib import admin
from .models import EligibilityRule, ScholarshipScheme, SchemeDocumentRequirement

admin.site.register(ScholarshipScheme)
admin.site.register(SchemeDocumentRequirement)
admin.site.register(EligibilityRule)
