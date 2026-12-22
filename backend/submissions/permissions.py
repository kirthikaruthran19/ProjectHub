from rest_framework.permissions import BasePermission


class IsSubmissionParticipant(BasePermission):
    """Allow Admins, submitters, and assigned project/team reviewers."""

    message = "You do not have permission to access this submission."

    def is_admin(self, user):
        return (
            user.is_authenticated
            and user.is_active
            and (
                user.is_superuser
                or getattr(user, "role", None) == "ADMIN"
            )
        )

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        return (
            user.is_superuser
            or getattr(user, "role", None) in [
                "ADMIN",
                "PROJECT_MANAGER",
                "PROJECT_LEAD",
                "TEAM_LEAD",
                "EMPLOYEE",
            ]
        )

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user.is_authenticated or not user.is_active:
            return False

        if self.is_admin(user):
            return True

        if obj.submitted_by_id == user.id:
            return True

        task = obj.task
        if not task or not task.project:
            return False

        role = getattr(user, "role", None)

        if role == "PROJECT_MANAGER":
            return task.project.project_manager_id == user.id

        if role == "PROJECT_LEAD":
            return task.project.project_lead_id == user.id

        if role == "TEAM_LEAD":
            return (
                task.team_id is not None
                and task.team.team_leader_id == user.id
            )

        return False


class IsSubmissionReviewer(BasePermission):
    """Only Admins and users assigned as project/team reviewers can review."""

    message = (
        "Only the assigned Project Lead, Project Manager, Team Lead, "
        "or Admin can review this submission."
    )

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        return (
            user.is_superuser
            or getattr(user, "role", None) in [
                "ADMIN",
                "PROJECT_MANAGER",
                "PROJECT_LEAD",
                "TEAM_LEAD",
            ]
        )

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user.is_authenticated or not user.is_active:
            return False

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            return True

        task = obj.task
        if not task or not task.project:
            return False

        role = getattr(user, "role", None)

        if role == "PROJECT_MANAGER":
            return task.project.project_manager_id == user.id

        if role == "PROJECT_LEAD":
            return task.project.project_lead_id == user.id

        if role == "TEAM_LEAD":
            return (
                task.team_id is not None
                and task.team.team_leader_id == user.id
            )

        return False
