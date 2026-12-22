from rest_framework.permissions import BasePermission


class IsProjectHubAdmin(BasePermission):
    message = "Only administrators can manage system settings."

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (
                user.is_superuser
                or getattr(user, "role", None) == "ADMIN"
            )
        )