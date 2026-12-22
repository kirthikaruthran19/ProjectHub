from accounts.permissions import IsPasswordChanged

from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from employees.models import Employee
from projects.models import Project
from submissions.models import Submission
from tasks.models import Task
from teams.models import Team, TeamMember

from .permissions import IsActiveTeamLead



def display_name(user):
    if not user:
        return "Unassigned"
    return user.get_full_name().strip() or user.username



class TeamLeaderDashboardAPIView(APIView):
    """
    Read-only summary for the authenticated Team Lead.
    Data is scoped to teams led by request.user.
    """

    permission_classes = [IsAuthenticated, IsActiveTeamLead, IsPasswordChanged]

    def get(self, request):
        user = request.user
        today = timezone.localdate()
        next_week = today + timedelta(days=7)

        teams = Team.objects.filter(
            team_leader=user,
            status="ACTIVE",
        ).select_related("department").distinct()

        team_ids = list(teams.values_list("id", flat=True))

        members_qs = TeamMember.objects.filter(
            team_id__in=team_ids,
            status="ACTIVE",
            employee__employment_status="ACTIVE",
        ).select_related(
            "employee__user",
            "employee__designation",
            "team",
        ).distinct()

        tasks_qs = Task.objects.filter(
            team_id__in=team_ids,
        ).select_related(
            "project",
            "team",
            "assigned_to__user",
        ).distinct()

        projects_qs = Project.objects.filter(
            Q(tasks__team_id__in=team_ids)
            | Q(workflows__executions__assigned_team_id__in=team_ids)
        ).select_related(
            "client",
            "project_manager",
        ).distinct()

        submissions_qs = Submission.objects.filter(
            task__team_id__in=team_ids,
        ).select_related(
            "task",
            "task__project",
            "submitted_by",
        ).distinct()

        active_tasks = tasks_qs.exclude(
            status__in=["COMPLETED", "CANCELLED"]
        )
        overdue_tasks = active_tasks.filter(due_date__lt=today)
        due_soon_tasks = active_tasks.filter(
            due_date__gte=today,
            due_date__lte=next_week,
        )

        pending_submissions = submissions_qs.filter(
            status__in=["SUBMITTED", "UNDER_REVIEW"]
        )

        team_data = []
        for team in teams:
            team_members = members_qs.filter(team_id=team.id)
            team_data.append({
                "id": team.id,
                "team_code": team.team_code,
                "team_name": team.team_name,
                "department_name": team.department.name if team.department else "",
                "member_count": team_members.count(),
            })

        member_data = []
        for membership in members_qs.order_by(
            "employee__user__first_name",
            "employee__user__last_name",
        )[:12]:
            employee = membership.employee
            member_data.append({
                "id": employee.id,
                "employee_code": employee.employee_code,
                "name": display_name(employee.user),
                "email": employee.user.email,
                "designation": (
                    employee.designation.name
                    if employee.designation else "Not specified"
                ),
                "team_name": membership.team.team_name,
            })

        project_data = []
        for project in projects_qs.order_by("-updated_at")[:8]:
            project_data.append({
                "id": project.id,
                "project_code": project.project_code,
                "project_name": project.project_name,
                "status": project.status,
                "priority": project.priority,
                "progress": project.progress,
                "start_date": project.start_date.isoformat() if project.start_date else None,
                "end_date": project.end_date.isoformat() if project.end_date else None,
            })

        task_data = []
        for task in tasks_qs.order_by("due_date", "-updated_at")[:10]:
            task_data.append({
                "id": task.id,
                "task_code": task.task_code,
                "title": task.title,
                "project_name": task.project.project_name,
                "team_name": task.team.team_name if task.team else "",
                "assigned_to_name": display_name(task.assigned_to.user),
                "status": task.status,
                "priority": task.priority,
                "due_date": task.due_date.isoformat() if task.due_date else None,
                "progress": task.progress,
            })

        submission_data = []
        for submission in pending_submissions.order_by("-submitted_at")[:8]:
            submission_data.append({
                "id": submission.id,
                "submission_title": submission.submission_title,
                "task_title": submission.task.title,
                "project_name": submission.task.project.project_name,
                "submitted_by_name": display_name(submission.submitted_by),
                "status": submission.status,
                "submitted_at": (
                    submission.submitted_at.isoformat()
                    if submission.submitted_at else None
                ),
            })

        return Response({
            "team_lead": {
                "id": user.id,
                "name": display_name(user),
                "email": user.email,
            },
            "summary": {
                "total_teams": teams.count(),
                "total_members": members_qs.count(),
                "active_projects": projects_qs.filter(status="ACTIVE").count(),
                "total_projects": projects_qs.count(),
                "total_tasks": tasks_qs.count(),
                "in_progress_tasks": tasks_qs.filter(status="IN_PROGRESS").count(),
                "completed_tasks": tasks_qs.filter(status="COMPLETED").count(),
                "overdue_tasks": overdue_tasks.count(),
                "due_soon_tasks": due_soon_tasks.count(),
                "pending_approvals": pending_submissions.count(),
            },
            "teams": team_data,
            "members": member_data,
            "projects": project_data,
            "tasks": task_data,
            "pending_submissions": submission_data,
        })
