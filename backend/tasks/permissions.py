from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_admin(user):
    return bool(
        user and user.is_authenticated and user.is_active
        and (user.is_superuser or getattr(user, "role", None) == "ADMIN")
    )


class IsProjectHubAdmin(BasePermission):
    """Admin-only permission retained for compatibility."""
    message = "Only Admin users can manage this resource."

    def has_permission(self, request, view):
        return is_admin(request.user)


class IsAdminOrAssignedProjectTaskUser(BasePermission):
    """
    Admin: full task access.
    Project Manager / Project Lead: access within assigned projects.
    Team Lead: read-only access to tasks belonging to teams they lead.
    Employee: read-only task details plus progress/status actions for
    tasks assigned to their employee profile.
    """
    message = "You can access tasks only within your assigned projects or team."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if is_admin(user):
            return True

        role = getattr(user, "role", None)
        action = getattr(view, "action", None)

        if role in {"PROJECT_MANAGER", "PROJECT_LEAD"}:
            return True

        if role == "TEAM_LEAD":
            return request.method in SAFE_METHODS

        if role == "EMPLOYEE":
            return request.method in SAFE_METHODS or action in {
                "update_status", "update_progress"
            }

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if is_admin(user):
            return True

        role = getattr(user, "role", None)
        project = getattr(obj, "project", None)
        if project is None and hasattr(obj, "task"):
            project = getattr(obj.task, "project", None)
        if project is None:
            return False

        if role == "PROJECT_MANAGER":
            return project.project_manager_id == user.id
        if role == "PROJECT_LEAD":
            return getattr(project, "project_lead_id", None) == user.id
        if role == "EMPLOYEE":
            task = obj if hasattr(obj, "assigned_to_id") else getattr(obj, "task", None)
            return bool(task and task.assigned_to and task.assigned_to.user_id == user.id)
        if role == "TEAM_LEAD":
            task = obj if hasattr(obj, "team_id") else getattr(obj, "task", None)
            return bool(task and task.team_id and task.team.team_leader_id == user.id)
        return False


# Backward-compatible alias for existing imports.
IsAdminOrProjectLeadTaskManager = IsAdminOrAssignedProjectTaskUser
