from django.contrib import admin
from .models import ApplicationDocument, OCRResult

admin.site.register(ApplicationDocument)
admin.site.register(OCRResult)
