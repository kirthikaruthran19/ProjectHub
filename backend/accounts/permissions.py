from rest_framework.permissions import BasePermission


class IsAdminUser(BasePermission):

    message = "Only ProjectHub administrators can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role == "ADMIN"
            and request.user.is_superuser
        )


class IsPasswordChanged(BasePermission):

    message = (
        "Please change your temporary password "
        "before accessing ProjectHub."
    )

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and not request.user.is_first_login
        )
