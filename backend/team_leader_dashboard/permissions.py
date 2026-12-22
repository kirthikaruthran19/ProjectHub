from rest_framework.permissions import BasePermission


class IsActiveTeamLead(BasePermission):
    message = "Only active Team Lead accounts can access this dashboard."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (
                user.is_superuser
                or getattr(user, "role", None) == "TEAM_LEAD"
            )
        )
