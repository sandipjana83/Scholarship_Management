from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    # Interactive OpenAPI / Swagger Documentation
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    # Versioned Modular REST APIs
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/students/", include("apps.students.urls")),
    path("api/v1/schemes/", include("apps.schemes.urls")),
    path("api/v1/applications/", include("apps.applications.urls")),
    path("api/v1/documents/", include("apps.documents.urls")),
    path("api/v1/verification/", include("apps.verification.urls")),
    path("api/v1/eligibility/", include("apps.eligibility.urls")),
    path("api/v1/selection/", include("apps.selection.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/fellowships/", include("apps.fellowships.urls")),
    path("api/v1/analytics/", include("apps.analytics.urls")),
    path("api/v1/audit-logs/", include("apps.audit_logs.urls")),
    path(
        "api/v1/document-intelligence/",
        include("apps.document_intelligence.urls")
    ),
    path("api/v1/eligibility/", include("apps.eligibility.urls")),
]
