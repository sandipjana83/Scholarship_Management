from django.urls import path
from .views import (
    ChangePasswordView,
    LoginView,
    LogoutView,
    MeProfileView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RefreshTokenView,
    StaffUserListCreateView,
    StudentRegisterView,
)

urlpatterns = [
    path("register/", StudentRegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("token/refresh/", RefreshTokenView.as_view(), name="auth-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeProfileView.as_view(), name="auth-me"),
    path("users/", StaffUserListCreateView.as_view(), name="staff-users"),
    path("change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("password-reset/", PasswordResetRequestView.as_view(), name="auth-password-reset"),
    path("password-reset-confirm/", PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),
]