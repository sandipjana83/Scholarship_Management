from rest_framework.permissions import BasePermission


class HasRole(BasePermission):
    """Reusable RBAC permission checking if the user holds one of allowed_roles."""

    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in self.allowed_roles
        )


class IsStudent(HasRole):
    allowed_roles = ("STUDENT",)


class IsVerificationOfficer(HasRole):
    allowed_roles = ("VERIFICATION_OFFICER", "SUPER_ADMIN")


class IsSchemeAdmin(HasRole):
    allowed_roles = ("SCHEME_ADMIN", "SUPER_ADMIN")


class IsSelectionCommittee(HasRole):
    allowed_roles = ("SELECTION_COMMITTEE", "SUPER_ADMIN")


class IsSuperAdmin(HasRole):
    allowed_roles = ("SUPER_ADMIN",)


class IsOfficial(HasRole):
    allowed_roles = (
        "VERIFICATION_OFFICER",
        "SCHEME_ADMIN",
        "SELECTION_COMMITTEE",
        "SUPER_ADMIN",
    )


class IsApplicationOwnerOrOfficial(BasePermission):
    """Prevents unauthenticated access and stops students from accessing others' records."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.user.role != "STUDENT":
            return True
        if hasattr(obj, "student"):
            return obj.student.user_id == request.user.id
        if hasattr(obj, "application"):
            return obj.application.student.user_id == request.user.id
        return False
