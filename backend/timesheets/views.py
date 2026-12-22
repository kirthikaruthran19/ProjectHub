from accounts.permissions import IsPasswordChanged

from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response
from .models import TimeEntry
from .serializers import TimeEntrySerializer
from tasks.models import Task


class IsEmployee(BasePermission):
    message = "Only Employee accounts can access personal timesheets."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and getattr(user, "role", None) == "EMPLOYEE")



class TimeEntryViewSet(viewsets.ModelViewSet):
    serializer_class = TimeEntrySerializer
    permission_classes = [IsAuthenticated, IsEmployee, IsPasswordChanged]

    def get_queryset(self):
        user = self.request.user
        if not user.is_active or getattr(user, "role", None) != "EMPLOYEE":
            return TimeEntry.objects.none()
        return TimeEntry.objects.filter(employee=user).select_related("project", "task", "employee")

    def _validate_scope(self, *, project_id=None, task_id=None):
        user = self.request.user
        if task_id:
            task = Task.objects.filter(pk=task_id, assigned_to__user=user).first()
            if not task:
                raise PermissionDenied("You can only log time against tasks assigned to you.")
            if project_id and task.project_id != project_id:
                raise ValidationError({"project": "The selected project does not match the selected task."})
        elif project_id and not Task.objects.filter(
            assigned_to__user=user, project_id=project_id
        ).exists():
            raise PermissionDenied("You can only log time against your assigned projects.")

    def perform_create(self, serializer):
        project = serializer.validated_data.get("project")
        task = serializer.validated_data.get("task")
        self._validate_scope(
            project_id=project.pk if project else None,
            task_id=task.pk if task else None,
        )
        serializer.save(employee=self.request.user)

    def perform_update(self, serializer):
        entry = self.get_object()
        if entry.status != "DRAFT":
            raise ValidationError("Only draft timesheet entries can be edited.")
        project = serializer.validated_data.get("project", entry.project)
        task = serializer.validated_data.get("task", entry.task)
        self._validate_scope(
            project_id=project.pk if project else None,
            task_id=task.pk if task else None,
        )
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        entry = self.get_object()
        if entry.status != "DRAFT":
            raise ValidationError("Only draft timesheet entries can be deleted.")
        entry.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="submit")
    def submit(self, request, pk=None):
        entry = self.get_object()
        if entry.status != "DRAFT":
            raise ValidationError("Only draft timesheet entries can be submitted.")
        entry.status = "SUBMITTED"
        entry.save(update_fields=["status", "updated_at"])
        return Response({"message": "Timesheet entry submitted.", "entry": self.get_serializer(entry).data})
