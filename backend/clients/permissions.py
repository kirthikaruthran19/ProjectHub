from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminOrProjectManagerReadOnly(BasePermission):
    """Admins retain client management; Project Managers may view clients only."""
    message = "Project Managers may view client records but cannot modify them."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True
        return getattr(user, "role", None) == "PROJECT_MANAGER" and request.method in SAFE_METHODS
