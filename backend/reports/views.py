from accounts.permissions import IsPasswordChanged

from django.utils import timezone
from django.db.models import Count, Q

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .permissions import IsReportsAdmin

from employees.models import Employee
from departments.models import Department
from designations.models import Designation
from clients.models import Client
from projects.models import Project
from teams.models import Team
from tasks.models import Task
from submissions.models import Submission
from workflows.models import ProjectWorkflow



class DashboardSummaryAPIView(APIView):
    permission_classes = [IsReportsAdmin, IsPasswordChanged]

    def get(self, request):
        today = timezone.localdate()

        # --------------------------------------------------
        # EMPLOYEES
        # --------------------------------------------------

        total_employees = Employee.objects.count()

        active_employees = Employee.objects.filter(
            employment_status="ACTIVE",
            user__is_active=True
        ).count()

        # --------------------------------------------------
        # DEPARTMENTS
        # --------------------------------------------------

        total_departments = Department.objects.count()

        # --------------------------------------------------
        # DESIGNATIONS
        # --------------------------------------------------

        total_designations = Designation.objects.count()

        # --------------------------------------------------
        # CLIENTS
        # --------------------------------------------------

        total_clients = Client.objects.count()

        active_clients = Client.objects.filter(
            status="ACTIVE"
        ).count()

        # --------------------------------------------------
        # PROJECTS
        # --------------------------------------------------

        total_projects = Project.objects.count()

        active_projects = Project.objects.filter(
            status="ACTIVE"
        ).count()

        completed_projects = Project.objects.filter(
            status="COMPLETED"
        ).count()

        delayed_projects = Project.objects.filter(
            end_date__lt=today
        ).exclude(
            status__in=["COMPLETED", "CANCELLED"]
        ).count()

        # --------------------------------------------------
        # TASKS
        # --------------------------------------------------

        total_tasks = Task.objects.count()

        todo_tasks = Task.objects.filter(
            status="TODO"
        ).count()

        in_progress_tasks = Task.objects.filter(
            status="IN_PROGRESS"
        ).count()

        completed_tasks = Task.objects.filter(
            status="COMPLETED"
        ).count()

        overdue_tasks = Task.objects.filter(
            due_date__lt=today
        ).exclude(
            status__in=["COMPLETED", "CANCELLED"]
        ).count()

        # --------------------------------------------------
        # SUBMISSIONS
        # --------------------------------------------------

        total_submissions = Submission.objects.count()

        approved_submissions = Submission.objects.filter(
            status="APPROVED"
        ).count()

        rejected_submissions = Submission.objects.filter(
            status="REJECTED"
        ).count()

        pending_submissions = Submission.objects.filter(
            status__in=[
                "SUBMITTED",
                "UNDER_REVIEW",
                "REVISION_REQUIRED"
            ]
        ).count()

        # --------------------------------------------------
        # TEAMS
        # --------------------------------------------------

        total_teams = Team.objects.count()

        active_teams = Team.objects.filter(
            status="ACTIVE"
        ).count()

        # --------------------------------------------------
        # WORKFLOWS
        # --------------------------------------------------

        total_workflows = ProjectWorkflow.objects.count()

        completed_workflows = ProjectWorkflow.objects.filter(
            status="COMPLETED"
        ).count()

        # --------------------------------------------------
        # RESPONSE
        # --------------------------------------------------

        data = {
            "total_employees": total_employees,
            "active_employees": active_employees,

            "total_departments": total_departments,
            "total_designations": total_designations,

            "total_clients": total_clients,
            "active_clients": active_clients,

            "total_projects": total_projects,
            "active_projects": active_projects,
            "completed_projects": completed_projects,
            "delayed_projects": delayed_projects,

            "total_tasks": total_tasks,
            "todo_tasks": todo_tasks,
            "in_progress_tasks": in_progress_tasks,
            "completed_tasks": completed_tasks,
            "overdue_tasks": overdue_tasks,

            "total_submissions": total_submissions,
            "approved_submissions": approved_submissions,
            "rejected_submissions": rejected_submissions,
            "pending_submissions": pending_submissions,

            "total_teams": total_teams,
            "active_teams": active_teams,

            "total_workflows": total_workflows,
            "completed_workflows": completed_workflows,
        }

        return Response(data, status=status.HTTP_200_OK)


# ==========================================================
# PROJECT PERFORMANCE
# ==========================================================


class ProjectPerformanceAPIView(APIView):
    permission_classes = [IsReportsAdmin, IsPasswordChanged]

    def get(self, request):

        projects = Project.objects.annotate(
            total_tasks=Count(
                "tasks",
                distinct=True
            ),
            completed_tasks=Count(
                "tasks",
                filter=Q(tasks__status="COMPLETED"),
                distinct=True
            )
        ).select_related("client")

        data = []

        for project in projects:

            data.append({
                "project_id": project.id,
                "project_name": project.project_name,
                "project_code": project.project_code,
                "status": project.status,
                "progress": project.progress,
                "total_tasks": project.total_tasks,
                "completed_tasks": project.completed_tasks,
            })

        return Response(data, status=status.HTTP_200_OK)


# ==========================================================
# TEAM PERFORMANCE
# ==========================================================


class TeamPerformanceAPIView(APIView):
    permission_classes = [IsReportsAdmin, IsPasswordChanged]

    def get(self, request):

        teams = Team.objects.annotate(
            total_members=Count(
                "members",
                filter=Q(members__status="ACTIVE"),
                distinct=True
            ),
            total_tasks=Count(
                "tasks",
                distinct=True
            ),
            completed_tasks=Count(
                "tasks",
                filter=Q(tasks__status="COMPLETED"),
                distinct=True
            )
        ).select_related("department")

        data = []

        for team in teams:

            data.append({
                "team_id": team.id,
                "team_name": team.team_name,
                "department_name": (
                    team.department.name if team.department else None
                ),
                "total_members": team.total_members,
                "total_tasks": team.total_tasks,
                "completed_tasks": team.completed_tasks,
            })

        return Response(data, status=status.HTTP_200_OK)


# ==========================================================
# EMPLOYEE PERFORMANCE
# ==========================================================


class EmployeePerformanceAPIView(APIView):
    permission_classes = [IsReportsAdmin, IsPasswordChanged]

    def get(self, request):

        employees = Employee.objects.select_related(
            "user"
        ).annotate(
            total_tasks=Count(
                "assigned_tasks",
                distinct=True
            ),
            completed_tasks=Count(
                "assigned_tasks",
                filter=Q(assigned_tasks__status="COMPLETED"),
                distinct=True
            )
        )

        data = []

        for employee in employees:

            data.append({
                "employee_id": employee.id,
                "employee_name": (
                    employee.user.get_full_name()
                    or employee.user.username
                ),
                "employee_code": employee.employee_code,
                "total_tasks": employee.total_tasks,
                "completed_tasks": employee.completed_tasks,
                "pending_tasks": (
                    employee.total_tasks - employee.completed_tasks
                ),
            })

        return Response(data, status=status.HTTP_200_OK)


# ==========================================================
# SUBMISSION ANALYTICS
# ==========================================================


class SubmissionAnalyticsAPIView(APIView):
    permission_classes = [IsReportsAdmin, IsPasswordChanged]

    def get(self, request):

        data = list(
            Submission.objects.values("status").annotate(
                count=Count("id")
            ).order_by("status")
        )

        return Response(data, status=status.HTTP_200_OK)
