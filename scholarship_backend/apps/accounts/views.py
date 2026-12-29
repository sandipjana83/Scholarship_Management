from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework.permissions import IsAuthenticated
from apps.audit_logs.services import log_action
from core.permissions import IsSuperAdmin
from .serializers import (
    CustomTokenObtainPairSerializer,
    StaffUserCreateSerializer,
    StudentRegistrationSerializer,
    UserProfileSerializer,
)
from django.apps import apps as django_apps
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from .serializers import ChangePasswordSerializer

User = get_user_model()


class StudentRegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = StudentRegistrationSerializer


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class RefreshTokenView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class LogoutView(APIView):
    """Blacklists the refresh token so it cannot be reused."""

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        token = RefreshToken(refresh_token)
        token.blacklist()
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_205_RESET_CONTENT)


class MeProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user


class StaffUserListCreateView(generics.ListCreateAPIView):
    """Super Admin endpoint to list and provision official accounts."""

    permission_classes = [IsSuperAdmin]
    queryset = User.objects.all()
    filterset_fields = ("role", "is_active")
    search_fields = ("email", "full_name")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return StaffUserCreateSerializer
        return UserProfileSerializer

    def perform_create(self, serializer):
        user = serializer.save()
        log_action(
            actor=self.request.user,
            action="STAFF_USER_CREATED",
            entity_type="User",
            entity_id=str(user.id),
            details={"email": user.email, "role": user.role},
            request=self.request,
        )

# from rest_framework import status
# from rest_framework.response import Response
# from rest_framework.views import APIView



class ChangePasswordView(APIView):
    """Allows any authenticated user to change their own password."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data["current_password"]):
            return Response(
                {"current_password": ["Current password is incorrect."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)



class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        portal = (request.data.get("portal") or "student").strip().lower()
        if portal not in ("student", "admin"):
            portal = "student"

        if not email:
            return Response(
                {"detail": "Please enter your registered email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()
        user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/")
            reset_link = f"{frontend_url}/reset-password/{uid}/{token}?portal={portal}"

            send_mail(
                subject="Password Reset Request - MoTA Tribal Scholarship Portal",
                message=(
                    f"Hello {getattr(user, 'full_name', '') or user.email},\n\n"
                    f"We received a request to reset your password for the Tribal Scholarship & Fellowship Portal.\n\n"
                    f"Click the link below to set a new password:\n{reset_link}\n\n"
                    f"If you did not request this, you can safely ignore this email."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

            AuditLog = next((m for m in django_apps.get_models() if m.__name__ == "AuditLog"), None)
            if AuditLog is not None:
                AuditLog.objects.create(
                    actor=user,
                    action="PASSWORD_RESET_REQUESTED",
                    entity_type="User",
                    entity_id=str(user.pk),
                    details={"portal": portal},
                    ip_address=request.META.get("REMOTE_ADDR"),
                )

        # Always return a generic 200 response to prevent email enumeration
        return Response(
            {
                "message": "If an account exists for that email address, a password reset link has been sent."
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get("uid", "")
        token = request.data.get("token", "")
        new_password = request.data.get("new_password", "")
        confirm_password = request.data.get("confirm_password", "")

        if not uid or not token:
            return Response(
                {"detail": "Invalid or missing password reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not new_password or len(new_password) < 8:
            return Response(
                {"detail": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_password != confirm_password:
            return Response(
                {"detail": "Passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()
        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except Exception:
            return Response(
                {"detail": "Invalid or expired password reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"detail": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            return Response(
                {"detail": " ".join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        AuditLog = next((m for m in django_apps.get_models() if m.__name__ == "AuditLog"), None)
        if AuditLog is not None:
            AuditLog.objects.create(
                actor=user,
                action="PASSWORD_RESET_COMPLETED",
                entity_type="User",
                entity_id=str(user.pk),
                details={},
                ip_address=request.META.get("REMOTE_ADDR"),
            )

        return Response(
            {"message": "Password reset successful. You can now sign in with your new password."},
            status=status.HTTP_200_OK,
        )