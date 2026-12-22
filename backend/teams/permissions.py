from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsProjectHubAdmin(BasePermission):
    """Admin-only access for team management."""

    message = "Only Admin users can manage teams."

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


class IsAdminOrProjectLeadReadOnly(BasePermission):
    """
    Admins retain full team management access.

    Project Managers and Project Leads can view teams connected to
    projects assigned to them. They cannot create, update, delete,
    assign leaders, or manage team membership through this endpoint.
    """

    message = (
        "Only Admin users can modify teams. "
        "Project Managers and Project Leads have read-only access "
        "to teams in their assigned projects."
    )

    READ_ONLY_ROLES = {"PROJECT_MANAGER", "PROJECT_LEAD"}

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated or not user.is_active:
            return False

        role = getattr(user, "role", None)

        if user.is_superuser or role == "ADMIN":
            return True

        return role in self.READ_ONLY_ROLES and request.method in SAFE_METHODS

    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        role = getattr(user, "role", None)

        if role not in self.READ_ONLY_ROLES or request.method not in SAFE_METHODS:
            return False

        # The queryset is already scoped to the user's assigned projects.
        # Keep object-level verification as a second access-control layer.
        related_tasks = obj.tasks.select_related("project")

        if role == "PROJECT_MANAGER":
            return related_tasks.filter(
                project__project_manager_id=user.id
            ).exists()

        if role == "PROJECT_LEAD":
            return related_tasks.filter(
                project__project_lead_id=user.id
            ).exists()

        return False
