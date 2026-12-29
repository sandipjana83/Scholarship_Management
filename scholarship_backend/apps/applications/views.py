from django.apps import apps as django_apps
from rest_framework import decorators, status, viewsets
from rest_framework.exceptions import ValidationError,PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.students.models import StudentProfile
from core.permissions import IsApplicationOwnerOrOfficial, IsStudent
from .models import Application
from .serializers import ApplicationSerializer
from .services import generate_tracking_code, send_application_report_email, submit_application


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = [IsApplicationOwnerOrOfficial]
    filterset_fields = ("status", "scheme__code")
    search_fields = ("tracking_code", "student__user__full_name", "student__user__email")
    ordering_fields = ("created_at", "submitted_at")

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Application.objects.none()
        qs = Application.objects.select_related("student__user", "scheme").all()
        if getattr(user, "role", None) == "STUDENT":
            return qs.filter(student__user=user)
        return qs

    def create(self, request, *args, **kwargs):
        if request.user.role != "STUDENT":
            raise ValidationError("Only students can create scholarship applications.")

        profile, _ = StudentProfile.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        scheme = serializer.validated_data["scheme"]
        existing = Application.objects.filter(student=profile, scheme=scheme).first()

        if existing:
            if existing.status != Application.Status.DRAFT:
                raise ValidationError(
                    f"You have already submitted an application for {scheme.code} ({existing.tracking_code})."
                )
            existing.scheme_specific_data = serializer.validated_data.get(
                "scheme_specific_data", existing.scheme_specific_data
            )
            existing.save(update_fields=["scheme_specific_data", "updated_at"])
            return Response(ApplicationSerializer(existing).data, status=status.HTTP_200_OK)

        application = serializer.save(
            student=profile,
            tracking_code=str(generate_tracking_code(scheme.code))[:32],
        )
        return Response(
            ApplicationSerializer(application).data,
            status=status.HTTP_201_CREATED,
        )

    def destroy(self, request, *args, **kwargs):
        application = self.get_object()
        is_owner = application.student.user_id == request.user.id
        is_super_admin = getattr(request.user, "role", None) == "SUPER_ADMIN"

        if not (is_owner or is_super_admin):
            raise PermissionDenied("You can only delete your own scholarship application.")

        protected_statuses = {"SELECTED", "FELLOWSHIP_ACTIVE", "DISBURSED"}
        if application.status in protected_statuses:
            raise ValidationError(
                "Selected or active fellowship applications cannot be deleted."
            )

        tracking_code = application.tracking_code or str(application.id)
        scheme_code = getattr(application.scheme, "code", "")
        prev_status = application.status

        AuditLog = next(
            (m for m in django_apps.get_models() if m.__name__ == "AuditLog"),
            None,
        )
        if AuditLog is not None:
            AuditLog.objects.create(
                actor=request.user,
                action="APPLICATION_DELETED",
                entity_type="Application",
                entity_id=str(tracking_code),
                details={"scheme": scheme_code, "status": prev_status},
                ip_address=request.META.get("REMOTE_ADDR"),
            )

        application.delete()
        return Response(
            {"message": f"Application {tracking_code} has been deleted."},
            status=status.HTTP_200_OK,
        )
        
    @decorators.action(
        detail=True,
        methods=["post"],
        permission_classes=[IsStudent, IsApplicationOwnerOrOfficial],
    )
    def submit(self, request, pk=None):
        application = self.get_object()
        updated = submit_application(application, actor=request.user, request=request)
        return Response(ApplicationSerializer(updated).data, status=status.HTTP_200_OK)

    @decorators.action(
        detail=True,
        methods=["post"],
        url_path="send-report",
        permission_classes=[IsAuthenticated, IsApplicationOwnerOrOfficial],
    )
    def send_report(self, request, pk=None):
        application = self.get_object()
        try:
            sent_to = send_application_report_email(application)
        except Exception as exc:
            return Response(
                {"error": {"message": f"Failed to send email report: {str(exc)}"}},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        AuditLog = next(
            (m for m in django_apps.get_models() if m.__name__ == "AuditLog"),
            None,
        )
        if AuditLog is not None:
            AuditLog.objects.create(
                actor=request.user,
                action="EMAIL_APPLICATION_REPORT",
                entity_type="Application",
                entity_id=str(application.tracking_code or application.id),
                details={"sent_to": sent_to, "status": application.status},
                ip_address=request.META.get("REMOTE_ADDR"),
            )

        return Response(
            {
                "message": f"Application report sent to {sent_to}.",
                "sent_to": sent_to,
            },
            status=status.HTTP_200_OK,
        )