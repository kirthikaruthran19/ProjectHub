from accounts.permissions import IsPasswordChanged

from django.db.models import Q
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.utils.dateparse import parse_date
from decimal import Decimal, InvalidOperation

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Project, ProjectActivity
from .serializers import (
    ProjectSerializer,
    ProjectActivitySerializer,
)

from .permissions import IsAdminOrAssignedProjectUser

from .activity_services import (
    project_snapshot,
    log_project_activity,
)

from email_notifications.services import send_projecthub_email
from email_notifications.models import EmailLog
from notifications.models import Notification


User = get_user_model()


# =====================================================
# EMAIL NOTIFICATIONS
# =====================================================


def notify_project_manager(project, actor):

    manager = project.project_manager

    if not manager:
        return

    Notification.objects.create(
        recipient=manager,
        title=f"Project assigned: {project.project_name}",
        message=f"You are the Project Manager for {project.project_name} ({project.project_code}).",
        notification_type="SUCCESS",
        related_url=f"/(project-manager)/(tabs)/projects",
        created_by=actor,
    )

    if not manager.email:
        return

    send_projecthub_email(
        recipient=manager.email,
        subject=f"Project assigned: {project.project_name}",
        event_type=EmailLog.EventType.PROJECT_ASSIGNED,
        heading="A project has been assigned to you",
        message=(
            f"You have been assigned as Project Manager for "
            f"{project.project_name} ({project.project_code})."
        ),
        context={
            "project_name": project.project_name,
            "project_code": project.project_code,
            "project_status": project.get_status_display(),
        },
        created_by=actor,
        related_object=project,
    )



def notify_project_lead(project, actor):

    lead = project.project_lead

    if not lead:
        return

    Notification.objects.create(
        recipient=lead,
        title=f"Project assigned: {project.project_name}",
        message=f"You are the Project Lead for {project.project_name} ({project.project_code}).",
        notification_type="SUCCESS",
        related_url="/(project-lead)/(tabs)/projects",
        created_by=actor,
    )

    if not lead.email:
        return

    send_projecthub_email(
        recipient=lead.email,
        subject=f"Project assigned: {project.project_name}",
        event_type=EmailLog.EventType.PROJECT_ASSIGNED,
        heading="A project has been assigned to you",
        message=(
            f"You have been assigned as Project Lead for "
            f"{project.project_name} ({project.project_code})."
        ),
        context={
            "project_name": project.project_name,
            "project_code": project.project_code,
            "project_status": project.get_status_display(),
        },
        created_by=actor,
        related_object=project,
    )


# =====================================================
# PROJECT VIEWSET
# =====================================================


class ProjectViewSet(viewsets.ModelViewSet):

    """
    Project Management API.

    ADMIN:
        Full project management access.

    PROJECT_MANAGER:
        Access only to assigned projects.

    PROJECT_LEAD:
        Access only to assigned projects.
    """

    serializer_class = ProjectSerializer

    permission_classes = [
        IsAuthenticated,
        IsAdminOrAssignedProjectUser,
        IsPasswordChanged,
    ]

    queryset = Project.objects.select_related(
        "client",
        "project_manager",
        "project_lead",
        "created_by",
    ).prefetch_related("activities").all()

    # --------------------------------------------------
    # FILTERING AND SEARCH
    # --------------------------------------------------

    def get_queryset(self):

        queryset = super().get_queryset()

        user = self.request.user

        if (
            user.is_authenticated
            and not user.is_superuser
            and getattr(user, "role", None) == "PROJECT_MANAGER"
        ):
            queryset = queryset.filter(
                project_manager_id=user.id
            )

        elif (
            user.is_authenticated
            and not user.is_superuser
            and getattr(user, "role", None) == "PROJECT_LEAD"
        ):
            queryset = queryset.filter(
                project_lead_id=user.id
            )

        elif user.is_authenticated and not user.is_superuser:
            role = getattr(user, "role", None)
            if role == "EMPLOYEE":
                queryset = queryset.filter(tasks__assigned_to__user_id=user.id)
            elif role == "TEAM_LEAD":
                queryset = queryset.filter(tasks__team__team_leader_id=user.id)

        search = self.request.query_params.get("search")
        status_filter = self.request.query_params.get("status")
        priority = self.request.query_params.get("priority")
        client_id = self.request.query_params.get("client")
        manager_id = self.request.query_params.get("project_manager")
        lead_id = self.request.query_params.get("project_lead")

        if search:
            queryset = queryset.filter(
                Q(project_code__icontains=search)
                | Q(project_name__icontains=search)
                | Q(client__company_name__icontains=search)
            )

        if status_filter:
            queryset = queryset.filter(
                status=status_filter.upper()
            )

        if priority:
            queryset = queryset.filter(
                priority=priority.upper()
            )

        if client_id:
            queryset = queryset.filter(
                client_id=client_id
            )

        if manager_id:
            queryset = queryset.filter(
                project_manager_id=manager_id
            )

        if lead_id:
            queryset = queryset.filter(
                project_lead_id=lead_id
            )

        return queryset.distinct()

    # --------------------------------------------------
    # CREATE PROJECT
    # --------------------------------------------------

    @transaction.atomic
    def perform_create(self, serializer):

        project = serializer.save(
            created_by=self.request.user
        )

        log_project_activity(
            project=project,
            performed_by=self.request.user,
            action="CREATED",
            description=(
                f"Project {project.project_name} was created."
            ),
            new_value=project_snapshot(project),
        )

        # Project Manager assignment
        if project.project_manager:

            log_project_activity(
                project=project,
                performed_by=self.request.user,
                action="MANAGER_ASSIGNED",
                description="Project Manager assigned during project creation.",
                new_value={
                    "project_manager": project.project_manager_id
                },
            )

            notify_project_manager(
                project,
                self.request.user
            )

        # Project Lead assignment
        if project.project_lead:

            log_project_activity(
                project=project,
                performed_by=self.request.user,
                action="PROJECT_LEAD_ASSIGNED",
                description="Project Lead assigned during project creation.",
                new_value={
                    "project_lead": project.project_lead_id
                },
            )

            notify_project_lead(
                project,
                self.request.user
            )

    # --------------------------------------------------
    # UPDATE PROJECT
    # --------------------------------------------------

    @transaction.atomic
    def perform_update(self, serializer):

        project = self.get_object()

        old_data = project_snapshot(project)

        old_status = project.status
        old_manager = project.project_manager_id
        old_lead = project.project_lead_id
        old_progress = project.progress

        updated_project = serializer.save()

        new_data = project_snapshot(updated_project)

        # General project update
        if old_data != new_data:

            log_project_activity(
                project=updated_project,
                performed_by=self.request.user,
                action="UPDATED",
                description="Project details were updated.",
                old_value=old_data,
                new_value=new_data,
            )

        # Status change
        if old_status != updated_project.status:

            log_project_activity(
                project=updated_project,
                performed_by=self.request.user,
                action="STATUS_CHANGED",
                description=(
                    f"Project status changed from "
                    f"{old_status} to {updated_project.status}."
                ),
                old_value={
                    "status": old_status
                },
                new_value={
                    "status": updated_project.status
                },
            )

        # Project Manager change
        if old_manager != updated_project.project_manager_id:

            if old_manager is None:
                action_name = "MANAGER_ASSIGNED"
                description = "Project Manager assigned."

            elif updated_project.project_manager_id is None:
                action_name = "MANAGER_REMOVED"
                description = "Project Manager removed."

            else:
                action_name = "MANAGER_CHANGED"
                description = "Project Manager changed."

            log_project_activity(
                project=updated_project,
                performed_by=self.request.user,
                action=action_name,
                description=description,
                old_value={
                    "project_manager": old_manager
                },
                new_value={
                    "project_manager": updated_project.project_manager_id
                },
            )

            if (
                updated_project.project_manager_id
                and updated_project.project_manager_id != old_manager
            ):
                notify_project_manager(
                    updated_project,
                    self.request.user
                )

        # Project Lead change
        if old_lead != updated_project.project_lead_id:

            if old_lead is None:
                action_name = "PROJECT_LEAD_ASSIGNED"
                description = "Project Lead assigned."

            elif updated_project.project_lead_id is None:
                action_name = "PROJECT_LEAD_REMOVED"
                description = "Project Lead removed."

            else:
                action_name = "PROJECT_LEAD_CHANGED"
                description = "Project Lead changed."

            log_project_activity(
                project=updated_project,
                performed_by=self.request.user,
                action=action_name,
                description=description,
                old_value={
                    "project_lead": old_lead
                },
                new_value={
                    "project_lead": updated_project.project_lead_id
                },
            )

            if (
                updated_project.project_lead_id
                and updated_project.project_lead_id != old_lead
            ):
                notify_project_lead(
                    updated_project,
                    self.request.user
                )

        # Progress change
        if old_progress != updated_project.progress:

            log_project_activity(
                project=updated_project,
                performed_by=self.request.user,
                action="PROGRESS_UPDATED",
                description=(
                    f"Project progress changed from "
                    f"{old_progress}% to "
                    f"{updated_project.progress}%."
                ),
                old_value={
                    "progress": old_progress
                },
                new_value={
                    "progress": updated_project.progress
                },
            )

    # --------------------------------------------------
    # PROJECT LEADS AVAILABLE TO THE ASSIGNED MANAGER
    # --------------------------------------------------

    @action(detail=False, methods=["get"], url_path="available-project-leads")
    def available_project_leads(self, request):
        if getattr(request.user, "role", None) not in {"ADMIN", "PROJECT_MANAGER"} and not request.user.is_superuser:
            return Response({"detail": "Only Admins and Project Managers can view Project Leads."}, status=status.HTTP_403_FORBIDDEN)
        search = request.query_params.get("search", "").strip()
        leads = User.objects.filter(is_active=True, role=User.Role.PROJECT_LEAD).order_by("first_name", "last_name", "id")
        if search:
            leads = leads.filter(
                Q(first_name__icontains=search) | Q(last_name__icontains=search)
                | Q(username__icontains=search) | Q(email__icontains=search)
            )
        return Response([
            {"id": lead.id, "username": lead.username,
             "full_name": lead.get_full_name() or lead.username,
             "email": lead.email, "role": lead.role}
            for lead in leads[:200]
        ])

    # --------------------------------------------------
    # PROJECT MANAGER: UPDATE ONLY BUDGET AND END DATE
    # --------------------------------------------------

    @action(detail=True, methods=["patch"], url_path="update-budget-timeline")
    @transaction.atomic
    def update_budget_timeline(self, request, pk=None):
        project = self.get_object()
        if getattr(request.user, "role", None) not in {"ADMIN", "PROJECT_MANAGER"} and not request.user.is_superuser:
            return Response({"detail": "Only Admins and Project Managers can update project budget and timeline."}, status=status.HTTP_403_FORBIDDEN)

        updates = {}
        if "budget" in request.data:
            try:
                budget = Decimal(str(request.data.get("budget")))
            except (InvalidOperation, TypeError, ValueError):
                return Response({"budget": "Enter a valid budget amount."}, status=status.HTTP_400_BAD_REQUEST)
            if budget < 0:
                return Response({"budget": "Budget cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)
            updates["budget"] = budget

        if "end_date" in request.data:
            end_date = parse_date(str(request.data.get("end_date", "")))
            if not end_date:
                return Response({"end_date": "Use YYYY-MM-DD for the project end date."}, status=status.HTTP_400_BAD_REQUEST)
            if end_date < project.start_date:
                return Response({"end_date": "End date cannot be before the project start date."}, status=status.HTTP_400_BAD_REQUEST)
            updates["end_date"] = end_date

        if not updates:
            return Response({"detail": "Provide budget and/or end_date."}, status=status.HTTP_400_BAD_REQUEST)

        old_values = {field: str(getattr(project, field)) for field in updates}
        for field, value in updates.items():
            setattr(project, field, value)
        project.save(update_fields=[*updates.keys(), "updated_at"])
        log_project_activity(
            project=project, performed_by=request.user, action="UPDATED",
            description="Project budget and/or delivery deadline updated by Project Manager.",
            old_value=old_values,
            new_value={field: str(getattr(project, field)) for field in updates},
        )
        return Response({"success": True, "message": "Project budget and timeline updated successfully.", "data": self.get_serializer(project).data})

    # --------------------------------------------------
    # PROJECT DETAILS
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="details",
    )
    def details(self, request, pk=None):

        project = self.get_object()

        serializer = self.get_serializer(project)

        return Response(serializer.data)

    # --------------------------------------------------
    # UPDATE PROJECT STATUS
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="update-status",
    )
    @transaction.atomic
    def update_status(self, request, pk=None):

        project = self.get_object()

        new_status = request.data.get("status")

        allowed_statuses = dict(Project.STATUS_CHOICES)

        if new_status not in allowed_statuses:

            return Response(
                {
                    "success": False,
                    "message": "Invalid project status.",
                    "allowed_statuses": list(
                        allowed_statuses.keys()
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_status = project.status

        if old_status == new_status:

            return Response({
                "success": True,
                "message": "Project already has this status.",
                "data": self.get_serializer(project).data,
            })

        project.status = new_status

        project.save(
            update_fields=[
                "status",
                "updated_at"
            ]
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action="STATUS_CHANGED",
            description=(
                f"Project status changed from "
                f"{old_status} to {new_status}."
            ),
            old_value={
                "status": old_status
            },
            new_value={
                "status": new_status
            },
        )

        return Response({
            "success": True,
            "message": "Project status updated successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # UPDATE PROJECT PROGRESS
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="update-progress",
    )
    @transaction.atomic
    def update_progress(self, request, pk=None):

        project = self.get_object()

        progress = request.data.get("progress")

        try:
            progress = int(progress)

        except (TypeError, ValueError):

            return Response(
                {
                    "success": False,
                    "message": "Progress must be a valid integer.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not 0 <= progress <= 100:

            return Response(
                {
                    "success": False,
                    "message": "Progress must be between 0 and 100.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_progress = project.progress

        if old_progress == progress:

            return Response({
                "success": True,
                "message": "Project progress is already up to date.",
                "data": self.get_serializer(project).data,
            })

        project.progress = progress

        project.save(
            update_fields=[
                "progress",
                "updated_at"
            ]
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action="PROGRESS_UPDATED",
            description=(
                f"Project progress changed from "
                f"{old_progress}% to {progress}%."
            ),
            old_value={
                "progress": old_progress
            },
            new_value={
                "progress": progress
            },
        )

        return Response({
            "success": True,
            "message": "Project progress updated successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # ASSIGN PROJECT MANAGER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="assign-manager",
    )
    @transaction.atomic
    def assign_manager(self, request, pk=None):

        project = self.get_object()

        manager_id = request.data.get("project_manager")

        if not manager_id:

            return Response(
                {
                    "success": False,
                    "message": "Project Manager ID is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        manager = get_object_or_404(
            User,
            id=manager_id,
            is_active=True,
            role="PROJECT_MANAGER",
        )

        old_manager = project.project_manager_id

        if old_manager == manager.id:

            return Response({
                "success": True,
                "message": "This Project Manager is already assigned.",
                "data": self.get_serializer(project).data,
            })

        project.project_manager = manager

        project.save(
            update_fields=[
                "project_manager",
                "updated_at"
            ]
        )

        action_name = (
            "MANAGER_ASSIGNED"
            if old_manager is None
            else "MANAGER_CHANGED"
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action=action_name,
            description="Project Manager assigned or changed.",
            old_value={
                "project_manager": old_manager
            },
            new_value={
                "project_manager": manager.id
            },
        )

        notify_project_manager(
            project,
            request.user
        )

        return Response({
            "success": True,
            "message": "Project Manager assigned successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # REMOVE PROJECT MANAGER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-manager",
    )
    @transaction.atomic
    def remove_manager(self, request, pk=None):

        project = self.get_object()

        old_manager = project.project_manager_id

        if old_manager is None:

            return Response({
                "success": True,
                "message": "No Project Manager is currently assigned.",
            })

        project.project_manager = None

        project.save(
            update_fields=[
                "project_manager",
                "updated_at"
            ]
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action="MANAGER_REMOVED",
            description="Project Manager removed from the project.",
            old_value={
                "project_manager": old_manager
            },
            new_value={
                "project_manager": None
            },
        )

        return Response({
            "success": True,
            "message": "Project Manager removed successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # ASSIGN PROJECT LEAD
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="assign-project-lead",
    )
    @transaction.atomic
    def assign_project_lead(self, request, pk=None):

        project = self.get_object()

        lead_id = request.data.get("project_lead")

        if not lead_id:

            return Response(
                {
                    "success": False,
                    "message": "Project Lead ID is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        lead = get_object_or_404(
            User,
            id=lead_id,
            is_active=True,
            role="PROJECT_LEAD",
        )

        old_lead = project.project_lead_id

        if old_lead == lead.id:

            return Response({
                "success": True,
                "message": "This Project Lead is already assigned.",
                "data": self.get_serializer(project).data,
            })

        project.project_lead = lead

        project.save(
            update_fields=[
                "project_lead",
                "updated_at"
            ]
        )

        action_name = (
            "PROJECT_LEAD_ASSIGNED"
            if old_lead is None
            else "PROJECT_LEAD_CHANGED"
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action=action_name,
            description="Project Lead assigned or changed.",
            old_value={
                "project_lead": old_lead
            },
            new_value={
                "project_lead": lead.id
            },
        )

        notify_project_lead(
            project,
            request.user
        )

        return Response({
            "success": True,
            "message": "Project Lead assigned successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # REMOVE PROJECT LEAD
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-project-lead",
    )
    @transaction.atomic
    def remove_project_lead(self, request, pk=None):

        project = self.get_object()

        old_lead = project.project_lead_id

        if old_lead is None:

            return Response({
                "success": True,
                "message": "No Project Lead is currently assigned.",
            })

        project.project_lead = None

        project.save(
            update_fields=[
                "project_lead",
                "updated_at"
            ]
        )

        log_project_activity(
            project=project,
            performed_by=request.user,
            action="PROJECT_LEAD_REMOVED",
            description="Project Lead removed from the project.",
            old_value={
                "project_lead": old_lead
            },
            new_value={
                "project_lead": None
            },
        )

        return Response({
            "success": True,
            "message": "Project Lead removed successfully.",
            "data": self.get_serializer(project).data,
        })

    # --------------------------------------------------
    # PROJECT ACTIVITY HISTORY
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history",
    )
    def activity_history(self, request, pk=None):

        project = self.get_object()

        activities = ProjectActivity.objects.filter(
            project=project
        ).select_related("performed_by")

        action_filter = request.query_params.get("action")

        if action_filter:

            activities = activities.filter(
                action=action_filter.upper()
            )

        serializer = ProjectActivitySerializer(
            activities,
            many=True
        )

        return Response({
            "success": True,
            "count": activities.count(),
            "data": serializer.data,
        })
