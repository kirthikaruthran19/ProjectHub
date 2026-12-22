from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Q, Avg

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Task, TaskActivity
from teams.models import TeamMember
from .serializers import TaskSerializer, TaskActivitySerializer
from .permissions import IsAdminOrAssignedProjectTaskUser
from .activity_services import (
    task_snapshot,
    log_task_activity,
    log_task_update,
)
from projects.activity_services import log_project_activity
from email_notifications.services import send_projecthub_email
from email_notifications.models import EmailLog
from notifications.models import Notification



def notify_task_assignee(task, actor):
    employee = task.assigned_to
    user = employee.user if employee else None
    if not user:
        return

    Notification.objects.create(
        recipient=user,
        title=f"New task assigned: {task.title}",
        message=f"You have been assigned {task.task_code} for {task.project.project_name}. Due: {task.due_date}.",
        notification_type="INFO",
        related_url="/(employee)/(tabs)/tasks",
        created_by=actor,
    )

    if not user.email:
        return
    send_projecthub_email(
        recipient=user.email,
        subject=f"New task assigned: {task.title}",
        event_type=EmailLog.EventType.TASK_ASSIGNED,
        heading="A task has been assigned to you",
        message=(
            f"You have been assigned task {task.task_code}: {task.title} "
            f"for project {task.project.project_name}. "
            f"Due date: {task.due_date}."
        ),
        context={
            "task_title": task.title,
            "task_code": task.task_code,
            "project_name": task.project.project_name,
            "due_date": str(task.due_date),
            "priority": task.get_priority_display(),
        },
        created_by=actor,
        related_object=task,
    )



class TaskViewSet(viewsets.ModelViewSet):

    serializer_class = TaskSerializer

    def sync_project_progress(self, project, actor):
        """Keep project progress aligned with the average progress of its tasks."""
        aggregate = project.tasks.aggregate(value=Avg("progress"))["value"]
        if aggregate is None:
            return
        new_progress = max(0, min(100, round(float(aggregate))))
        old_progress = project.progress
        if old_progress == new_progress:
            return
        project.progress = new_progress
        project.save(update_fields=["progress", "updated_at"])
        log_project_activity(
            project=project,
            performed_by=actor,
            action="PROGRESS_UPDATED",
            description=f"Project progress recalculated from task progress ({old_progress}% to {new_progress}%).",
            old_value={"progress": old_progress},
            new_value={"progress": new_progress},
        )
    permission_classes = [IsAuthenticated, IsAdminOrAssignedProjectTaskUser, IsPasswordChanged]

    def get_queryset(self):

        queryset = Task.objects.select_related(
            "project",
            "team",
            "assigned_to",
            "assigned_to__user",
            "assigned_by",
            "created_by",
        ).all()

        user = self.request.user
        if user.is_authenticated and not user.is_superuser:
            role = getattr(user, "role", None)
            if role == "PROJECT_MANAGER":
                queryset = queryset.filter(project__project_manager_id=user.id)
            elif role == "PROJECT_LEAD":
                queryset = queryset.filter(project__project_lead_id=user.id)
            elif role == "EMPLOYEE":
                queryset = queryset.filter(assigned_to__user_id=user.id)
            elif role == "TEAM_LEAD":
                queryset = queryset.filter(team__team_leader_id=user.id)

        params = self.request.query_params

        search = params.get("search")
        task_status = params.get("status")
        priority = params.get("priority")
        project = params.get("project")
        team = params.get("team")
        assigned_to = params.get("assigned_to")

        if search:
            queryset = queryset.filter(
                Q(task_code__icontains=search)
                | Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(project__project_name__icontains=search)
                | Q(assigned_to__user__first_name__icontains=search)
                | Q(assigned_to__user__last_name__icontains=search)
            )

        if task_status:
            queryset = queryset.filter(status=task_status)

        if priority:
            queryset = queryset.filter(priority=priority)

        if project:
            queryset = queryset.filter(project_id=project)

        if team:
            queryset = queryset.filter(team_id=team)

        if assigned_to:
            queryset = queryset.filter(
                assigned_to_id=assigned_to
            )

        return queryset

    # ======================================================
    # CREATE TASK
    # ======================================================

    @transaction.atomic
    def _validate_project_task_scope(self, *, project, team=None, employee=None):
        user = self.request.user
        role = getattr(user, "role", None)
        if user.is_superuser or role == "ADMIN":
            return

        if role == "PROJECT_MANAGER":
            has_access = project.project_manager_id == user.id
        elif role == "PROJECT_LEAD":
            has_access = getattr(project, "project_lead_id", None) == user.id
        else:
            has_access = False

        if not has_access:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                "You can only create or update tasks in your assigned projects."
            )

        if team is not None and employee is not None:
            is_member = TeamMember.objects.filter(
                team=team,
                employee=employee,
                status="ACTIVE",
            ).exists()
            if not is_member:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(
                    "Assign the task to an active member of the selected team."
                )

    def perform_create(self, serializer):
        self._validate_project_task_scope(
            project=serializer.validated_data["project"],
            team=serializer.validated_data.get("team"),
            employee=serializer.validated_data.get("assigned_to"),
        )

        task = serializer.save(
            created_by=self.request.user,
            assigned_by=self.request.user,
        )

        log_task_activity(
            task=task,
            performed_by=self.request.user,
            action="CREATED",
            description=f"Task {task.task_code} was created.",
            new_value=task_snapshot(task),
        )

        self.sync_project_progress(task.project, self.request.user)

        if task.assigned_to_id:
            log_task_activity(
                task=task,
                performed_by=self.request.user,
                action="ASSIGNED",
                description=(
                    f"Task assigned to "
                    f"{task.assigned_to.user.get_full_name() or task.assigned_to.user.username}."
                ),
                new_value={
                    "assigned_to": task.assigned_to_id
                },
            )
            notify_task_assignee(task, self.request.user)

    # ======================================================
    # UPDATE TASK
    # ======================================================

    @transaction.atomic
    def perform_update(self, serializer):

        task = self.get_object()

        old_data = task_snapshot(task)
        old_assignee_id = task.assigned_to_id
        old_project = task.project

        self._validate_project_task_scope(
            project=serializer.validated_data.get("project", task.project),
            team=serializer.validated_data.get("team", task.team),
            employee=serializer.validated_data.get("assigned_to", task.assigned_to),
        )

        updated_task = serializer.save()

        new_data = task_snapshot(updated_task)
        if updated_task.assigned_to_id and updated_task.assigned_to_id != old_assignee_id:
            notify_task_assignee(updated_task, self.request.user)

        log_task_update(
            task=updated_task,
            performed_by=self.request.user,
            old_data=old_data,
            new_data=new_data,
        )
        if old_project.pk != updated_task.project_id:
            self.sync_project_progress(old_project, self.request.user)
        self.sync_project_progress(updated_task.project, self.request.user)

    # ======================================================
    # DISABLE PERMANENT DELETION
    # ======================================================

    def destroy(self, request, *args, **kwargs):

        return Response(
            {
                "message": (
                    "Permanent task deletion is disabled "
                    "to preserve task history."
                )
            },
            status=status.HTTP_409_CONFLICT,
        )

    # ======================================================
    # TASK DETAILS
    # ======================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="details",
    )
    def details(self, request, pk=None):

        task = self.get_object()

        serializer = self.get_serializer(task)

        return Response(serializer.data)

    # ======================================================
    # UPDATE TASK STATUS
    # ======================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="update-status",
    )
    @transaction.atomic
    def update_status(self, request, pk=None):

        task = self.get_object()

        new_status = request.data.get("status")

        valid_statuses = dict(Task.STATUS_CHOICES)

        if new_status not in valid_statuses:
            return Response(
                {"status": "Invalid task status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if task.status == new_status:
            return Response(
                TaskSerializer(task).data
            )

        old_status = task.status

        task.status = new_status

        if new_status == "COMPLETED":
            task.progress = 100

        task.save()
        self.sync_project_progress(task.project, request.user)

        log_task_activity(
            task=task,
            performed_by=request.user,
            action="STATUS_CHANGED",
            description=(
                f"Task status changed from "
                f"{old_status} to {new_status}."
            ),
            old_value={"status": old_status},
            new_value={
                "status": new_status,
                "progress": task.progress,
            },
        )

        return Response(
            TaskSerializer(task).data
        )

    # ======================================================
    # UPDATE TASK PROGRESS
    # ======================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="update-progress",
    )
    @transaction.atomic
    def update_progress(self, request, pk=None):

        task = self.get_object()

        progress = request.data.get("progress")

        try:
            progress = int(progress)
        except (TypeError, ValueError):
            return Response(
                {"progress": "Enter a valid whole number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not 0 <= progress <= 100:
            return Response(
                {"progress": "Progress must be between 0 and 100."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_progress = task.progress

        if old_progress == progress:
            return Response(
                TaskSerializer(task).data
            )

        task.progress = progress

        if progress == 100:
            task.status = "COMPLETED"
        elif task.status == "COMPLETED":
            task.status = "IN_PROGRESS"

        task.save()
        self.sync_project_progress(task.project, request.user)

        log_task_activity(
            task=task,
            performed_by=request.user,
            action="PROGRESS_UPDATED",
            description=(
                f"Task progress updated from "
                f"{old_progress}% to {progress}%."
            ),
            old_value={"progress": old_progress},
            new_value={
                "progress": progress,
                "status": task.status,
            },
        )

        return Response(
            TaskSerializer(task).data
        )

    # ======================================================
    # ASSIGN / REASSIGN EMPLOYEE
    # ======================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="assign",
    )
    @transaction.atomic
    def assign(self, request, pk=None):

        task = self.get_object()

        employee_id = request.data.get("assigned_to")

        if not employee_id:
            return Response(
                {"assigned_to": "Employee ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from employees.models import Employee

        try:
            employee = Employee.objects.select_related(
                "user"
            ).get(pk=employee_id)
        except Employee.DoesNotExist:
            return Response(
                {"assigned_to": "Employee not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if employee.status != "ACTIVE" or not employee.user.is_active:
            return Response(
                {"assigned_to": "Select an active employee."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_employee_id = task.assigned_to_id

        if old_employee_id == employee.id:
            return Response(
                TaskSerializer(task).data
            )

        task.assigned_to = employee
        task.assigned_by = request.user
        task.save()

        action_name = (
            "ASSIGNED" if old_employee_id is None
            else "REASSIGNED"
        )

        log_task_activity(
            task=task,
            performed_by=request.user,
            action=action_name,
            description=(
                f"Task assigned to "
                f"{employee.user.get_full_name() or employee.user.username}."
            ),
            old_value={"assigned_to": old_employee_id},
            new_value={"assigned_to": employee.id},
        )
        notify_task_assignee(task, request.user)

        return Response(
            TaskSerializer(task).data
        )

    # ======================================================
    # TASK ACTIVITY HISTORY
    # ======================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history",
    )
    def activity_history(self, request, pk=None):

        task = self.get_object()

        activities = TaskActivity.objects.filter(
            task=task
        ).select_related(
            "performed_by"
        )

        serializer = TaskActivitySerializer(
            activities,
            many=True
        )

        return Response({
            "count": activities.count(),
            "results": serializer.data,
        })
