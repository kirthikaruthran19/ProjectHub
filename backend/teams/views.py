from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, PermissionDenied

from .models import Team, TeamMember, TeamActivity
from .serializers import (
    TeamSerializer,
    TeamMemberSerializer,
    TeamActivitySerializer,
)
from .permissions import IsAdminOrProjectLeadReadOnly
from .activity_services import (
    team_snapshot,
    log_team_activity,
    log_team_member_activity,
)

from employees.models import Employee
from notifications.models import Notification


User = get_user_model()



class TeamViewSet(viewsets.ModelViewSet):

    serializer_class = TeamSerializer
    permission_classes = [IsAdminOrProjectLeadReadOnly, IsPasswordChanged]

    queryset = Team.objects.select_related(
        "department",
        "team_leader",
        "created_by",
    ).annotate(
        active_member_count=Count(
            "members",
            filter=Q(members__status="ACTIVE"),
            distinct=True,
        )
    )

    def get_queryset(self):

        queryset = super().get_queryset()

        # Project Managers and Project Leads see only teams connected
        # to projects assigned to their respective roles.
        user = self.request.user
        if user.is_authenticated and not user.is_superuser:
            role = getattr(user, "role", None)

            if role == "PROJECT_MANAGER":
                queryset = queryset.filter(
                    tasks__project__project_manager_id=user.id
                ).distinct()

            elif role == "PROJECT_LEAD":
                queryset = queryset.filter(
                    tasks__project__project_lead_id=user.id
                ).distinct()

        search = self.request.query_params.get("search")
        department = self.request.query_params.get("department")
        team_status = self.request.query_params.get("status")

        if search:
            queryset = queryset.filter(
                Q(team_code__icontains=search)
                | Q(team_name__icontains=search)
                | Q(department__name__icontains=search)
                | Q(team_leader__first_name__icontains=search)
                | Q(team_leader__last_name__icontains=search)
            )

        if department:
            queryset = queryset.filter(
                department_id=department
            )

        if team_status:
            queryset = queryset.filter(
                status=team_status.upper()
            )

        return queryset.order_by("team_name")

    def perform_create(self, serializer):

        with transaction.atomic():

            team = serializer.save(
                created_by=self.request.user
            )

            log_team_activity(
                team=team,
                performed_by=self.request.user,
                action="CREATED",
                description=(
                    f"Team {team.team_name} "
                    f"({team.team_code}) was created."
                ),
                new_value=team_snapshot(team),
            )

            if team.team_leader:

                log_team_activity(
                    team=team,
                    performed_by=self.request.user,
                    action="LEADER_ASSIGNED",
                    description="Initial Team Leader was assigned.",
                    new_value={
                        "team_leader_id": team.team_leader_id,
                        "team_leader_name": (
                            team.team_leader.get_full_name()
                            or team.team_leader.username
                        ),
                    },
                )

                Notification.objects.create(
                    recipient=team.team_leader,
                    title=f"Team assigned: {team.team_name}",
                    message=f"You have been assigned as Team Lead for {team.team_name}.",
                    notification_type="SUCCESS",
                    related_url="/(team-lead)",
                    created_by=self.request.user,
                )

    def perform_update(self, serializer):

        with transaction.atomic():

            team = self.get_object()

            old_data = team_snapshot(team)

            old_status = team.status
            old_leader_id = team.team_leader_id

            updated_team = serializer.save()

            new_data = team_snapshot(updated_team)

            if old_data != new_data:

                log_team_activity(
                    team=updated_team,
                    performed_by=self.request.user,
                    action="UPDATED",
                    description="Team information was updated.",
                    old_value=old_data,
                    new_value=new_data,
                )

            if old_status != updated_team.status:

                action_name = (
                    "ACTIVATED"
                    if updated_team.status == "ACTIVE"
                    else "DEACTIVATED"
                )

                log_team_activity(
                    team=updated_team,
                    performed_by=self.request.user,
                    action=action_name,
                    description=(
                        f"Team status changed from "
                        f"{old_status} to {updated_team.status}."
                    ),
                    old_value={"status": old_status},
                    new_value={"status": updated_team.status},
                )

            if old_leader_id != updated_team.team_leader_id:

                if updated_team.team_leader_id:

                    action_name = (
                        "LEADER_ASSIGNED"
                        if old_leader_id is None
                        else "LEADER_CHANGED"
                    )

                    log_team_activity(
                        team=updated_team,
                        performed_by=self.request.user,
                        action=action_name,
                        description="Team Leader assignment was updated.",
                        old_value={
                            "team_leader_id": old_leader_id
                        },
                        new_value={
                            "team_leader_id": (
                                updated_team.team_leader_id
                            )
                        },
                    )

                    Notification.objects.create(
                        recipient=updated_team.team_leader,
                        title=f"Team assigned: {updated_team.team_name}",
                        message=f"You have been assigned as Team Lead for {updated_team.team_name}.",
                        notification_type="SUCCESS",
                        related_url="/(team-lead)",
                        created_by=self.request.user,
                    )

                else:

                    log_team_activity(
                        team=updated_team,
                        performed_by=self.request.user,
                        action="LEADER_REMOVED",
                        description="Team Leader was removed.",
                        old_value={
                            "team_leader_id": old_leader_id
                        },
                        new_value=None,
                    )

    def destroy(self, request, *args, **kwargs):

        return Response(
            {
                "message": (
                    "Permanent team deletion is disabled "
                    "to preserve activity history. "
                    "Deactivate the team instead."
                )
            },
            status=status.HTTP_409_CONFLICT,
        )

    # --------------------------------------------------
    # TEAM DETAILS
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="details",
    )
    def details(self, request, pk=None):

        team = self.get_object()

        serializer = self.get_serializer(team)

        return Response(serializer.data)

    # --------------------------------------------------
    # ACTIVATE TEAM
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="activate",
    )
    def activate(self, request, pk=None):

        with transaction.atomic():

            team = self.get_object()

            if team.status == "ACTIVE":

                return Response({
                    "message": "Team is already active."
                })

            old_status = team.status

            team.status = "ACTIVE"
            team.save(update_fields=["status", "updated_at"])

            log_team_activity(
                team=team,
                performed_by=request.user,
                action="ACTIVATED",
                description="Team was activated.",
                old_value={"status": old_status},
                new_value={"status": "ACTIVE"},
            )

        return Response({
            "message": "Team activated successfully.",
            "data": TeamSerializer(team).data,
        })

    # --------------------------------------------------
    # DEACTIVATE TEAM
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="deactivate",
    )
    def deactivate(self, request, pk=None):

        with transaction.atomic():

            team = self.get_object()

            if team.status == "INACTIVE":

                return Response({
                    "message": "Team is already inactive."
                })

            old_status = team.status

            team.status = "INACTIVE"
            team.save(update_fields=["status", "updated_at"])

            log_team_activity(
                team=team,
                performed_by=request.user,
                action="DEACTIVATED",
                description="Team was deactivated.",
                old_value={"status": old_status},
                new_value={"status": "INACTIVE"},
            )

        return Response({
            "message": "Team deactivated successfully.",
            "data": TeamSerializer(team).data,
        })

    # --------------------------------------------------
    # ASSIGN TEAM LEADER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="assign-leader",
    )
    def assign_leader(self, request, pk=None):

        team = self.get_object()

        leader_id = request.data.get("team_leader")

        if not leader_id:

            raise ValidationError({
                "team_leader": "Team Leader ID is required."
            })

        leader = get_object_or_404(
            User,
            pk=leader_id,
            is_active=True,
            role="TEAM_LEAD",
        )

        with transaction.atomic():

            old_leader_id = team.team_leader_id

            if old_leader_id == leader.id:

                return Response({
                    "message": "This user is already the Team Leader."
                })

            team.team_leader = leader
            team.save(
                update_fields=["team_leader", "updated_at"]
            )

            Notification.objects.create(
                recipient=leader,
                title=f"Team assigned: {team.team_name}",
                message=f"You have been assigned as Team Lead for {team.team_name}.",
                notification_type="SUCCESS",
                related_url="/(team-lead)",
                created_by=request.user,
            )

            action_name = (
                "LEADER_ASSIGNED"
                if old_leader_id is None
                else "LEADER_CHANGED"
            )

            log_team_activity(
                team=team,
                performed_by=request.user,
                action=action_name,
                description=(
                    f"{leader.get_full_name() or leader.username} "
                    f"was assigned as Team Leader."
                ),
                old_value={
                    "team_leader_id": old_leader_id
                },
                new_value={
                    "team_leader_id": leader.id,
                    "team_leader_name": (
                        leader.get_full_name() or leader.username
                    ),
                },
            )

        return Response({
            "message": "Team Leader assigned successfully.",
            "data": TeamSerializer(team).data,
        })

    # --------------------------------------------------
    # REMOVE TEAM LEADER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-leader",
    )
    def remove_leader(self, request, pk=None):

        with transaction.atomic():

            team = self.get_object()

            if not team.team_leader:

                return Response({
                    "message": "No Team Leader is assigned."
                })

            old_leader = team.team_leader

            team.team_leader = None

            team.save(
                update_fields=["team_leader", "updated_at"]
            )

            log_team_activity(
                team=team,
                performed_by=request.user,
                action="LEADER_REMOVED",
                description="Team Leader was removed.",
                old_value={
                    "team_leader_id": old_leader.id,
                    "team_leader_name": (
                        old_leader.get_full_name()
                        or old_leader.username
                    ),
                },
                new_value=None,
            )

        return Response({
            "message": "Team Leader removed successfully.",
            "data": TeamSerializer(team).data,
        })

    # --------------------------------------------------
    # LIST TEAM MEMBERS
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="members",
    )
    def members(self, request, pk=None):

        team = self.get_object()

        members = TeamMember.objects.filter(
            team=team,
            status="ACTIVE",
        ).select_related(
            "employee",
            "employee__user",
            "employee__designation",
            "employee__designation__department",
            "assigned_by",
        )

        serializer = TeamMemberSerializer(
            members,
            many=True,
        )

        return Response({
            "count": members.count(),
            "results": serializer.data,
        })

    # --------------------------------------------------
    # ADD TEAM MEMBER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="add-member",
    )
    def add_member(self, request, pk=None):

        team = self.get_object()

        if team.status != "ACTIVE":

            raise ValidationError(
                "Cannot add members to an inactive team."
            )

        employee_id = request.data.get("employee")

        if not employee_id:

            raise ValidationError({
                "employee": "Employee ID is required."
            })

        employee = get_object_or_404(
            Employee.objects.select_related("user"),
            pk=employee_id,
        )

        with transaction.atomic():

            existing = TeamMember.objects.filter(
                team=team,
                employee=employee,
            ).first()

            if existing:

                if existing.status == "ACTIVE":

                    raise ValidationError(
                        "Employee is already assigned to this team."
                    )

                if (
                    employee.status != "ACTIVE"
                    or not employee.user.is_active
                ):

                    raise ValidationError(
                        "Cannot assign an inactive employee."
                    )

                existing.status = "ACTIVE"
                existing.assigned_by = request.user
                existing.save(
                    update_fields=[
                        "status",
                        "assigned_by",
                        "updated_at",
                    ]
                )

                member = existing

            else:

                serializer = TeamMemberSerializer(
                    data={
                        "team": team.id,
                        "employee": employee.id,
                    }
                )

                serializer.is_valid(raise_exception=True)

                member = serializer.save(
                    assigned_by=request.user
                )

            log_team_member_activity(
                team=team,
                performed_by=request.user,
                action="MEMBER_ADDED",
                employee=employee,
                description=(
                    f"Employee {employee.employee_code} "
                    f"was added to {team.team_name}."
                ),
            )

        return Response(
            {
                "message": "Team member added successfully.",
                "data": TeamMemberSerializer(member).data,
            },
            status=status.HTTP_201_CREATED,
        )

    # --------------------------------------------------
    # REMOVE TEAM MEMBER
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-member",
    )
    def remove_member(self, request, pk=None):

        team = self.get_object()

        employee_id = request.data.get("employee")

        if not employee_id:

            raise ValidationError({
                "employee": "Employee ID is required."
            })

        with transaction.atomic():

            member = get_object_or_404(
                TeamMember.objects.select_related("employee"),
                team=team,
                employee_id=employee_id,
                status="ACTIVE",
            )

            member.status = "INACTIVE"

            member.save(
                update_fields=["status", "updated_at"]
            )

            log_team_member_activity(
                team=team,
                performed_by=request.user,
                action="MEMBER_REMOVED",
                employee=member.employee,
                description=(
                    f"Employee {member.employee.employee_code} "
                    f"was removed from {team.team_name}."
                ),
                old_value={"status": "ACTIVE"},
                new_value={"status": "INACTIVE"},
            )

        return Response({
            "message": "Team member removed successfully."
        })

    # --------------------------------------------------
    # TEAM ACTIVITY HISTORY
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history",
    )
    def activity_history(self, request, pk=None):

        team = self.get_object()

        activities = TeamActivity.objects.filter(
            team=team
        ).select_related(
            "performed_by"
        ).order_by("-created_at")

        serializer = TeamActivitySerializer(
            activities,
            many=True,
        )

        return Response({
            "count": activities.count(),
            "results": serializer.data,
        })
