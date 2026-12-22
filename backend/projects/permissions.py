from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsProjectHubAdmin(BasePermission):
    """Admin-only permission retained for compatibility."""

    message = "Only Admin users can manage projects."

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


class IsAdminOrAssignedProjectLead(BasePermission):
    """
    Admin has full project access.

    Project Leads can:
    - View their assigned projects.
    - View project details and activity history.
    - Update project status.
    - Update project progress.

    Project Leads cannot create, delete, edit project details,
    or reassign project ownership.
    """

    message = "You can only access projects assigned to you."

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated or not user.is_active:
            return False

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        if getattr(user, "role", None) != "PROJECT_LEAD":
            return False

        if request.method in SAFE_METHODS:
            return True

        return getattr(view, "action", None) in {
            "update_status",
            "update_progress",
        }

    def has_object_permission(self, request, view, obj):

        user = request.user

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        return (
            getattr(user, "role", None) == "PROJECT_LEAD"
            and obj.project_lead_id == user.id
        )


class IsAdminOrAssignedProjectManager(BasePermission):
    """
    Admin has full project access.

    Project Managers can:
    - View their assigned projects.
    - View project details and activity history.
    - Update project status.
    - Update project progress.

    Project Managers cannot create, delete, edit project details,
    or reassign project ownership.
    """

    message = "You can only access projects assigned to you."

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated or not user.is_active:
            return False

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        if getattr(user, "role", None) != "PROJECT_MANAGER":
            return False

        if request.method in SAFE_METHODS:
            return True

        return getattr(view, "action", None) in {
            "update_status",
            "update_progress",
        }

    def has_object_permission(self, request, view, obj):

        user = request.user

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        return (
            getattr(user, "role", None) == "PROJECT_MANAGER"
            and obj.project_manager_id == user.id
        )


class IsAdminOrAssignedProjectUser(BasePermission):
    """
    Shared permission for Admin, Project Manager and Project Lead.

    Admin: Full access.
    Project Manager: Only assigned projects.
    Project Lead: Only assigned projects.

    Both assigned roles can update status and progress only.
    """

    message = "You do not have permission to access this project."

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated or not user.is_active:
            return False

        role = getattr(user, "role", None)

        if user.is_superuser or role == "ADMIN":
            return True

        if role not in {"PROJECT_MANAGER", "PROJECT_LEAD", "TEAM_LEAD", "EMPLOYEE"}:
            return False

        # Employee and Team Lead dashboards are read-only for project records.
        if role in {"TEAM_LEAD", "EMPLOYEE"}:
            return request.method in SAFE_METHODS

        if request.method in SAFE_METHODS:
            return True

        action = getattr(view, "action", None)
        if role == "PROJECT_MANAGER":
            return action in {
                "update_status",
                "update_progress",
                "assign_project_lead",
                "remove_project_lead",
                "update_budget_timeline",
                "available_project_leads",
            }

        return action in {"update_status", "update_progress"}

    def has_object_permission(self, request, view, obj):

        user = request.user

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        role = getattr(user, "role", None)

        if role == "PROJECT_MANAGER":
            return obj.project_manager_id == user.id

        if role == "PROJECT_LEAD":
            return obj.project_lead_id == user.id

        if role == "EMPLOYEE":
            return obj.tasks.filter(assigned_to__user_id=user.id).exists()

        if role == "TEAM_LEAD":
            return obj.tasks.filter(team__team_leader_id=user.id).exists()

        return False