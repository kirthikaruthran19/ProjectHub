from rest_framework.permissions import BasePermission


class IsProjectHubAdmin(BasePermission):
    message = "Only administrators can perform this action."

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


class IsNotificationOwner(BasePermission):
    message = "You can only access your own notifications."

    def has_object_permission(self, request, view, obj):
        return (
            request.user.is_authenticated
            and obj.recipient_id == request.user.id
        )