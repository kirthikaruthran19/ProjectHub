from rest_framework import serializers
from .models import ReportExport

class DashboardSummarySerializer(serializers.Serializer):

    total_employees = serializers.IntegerField()
    active_employees = serializers.IntegerField()

    total_departments = serializers.IntegerField()
    total_designations = serializers.IntegerField()

    total_clients = serializers.IntegerField()
    active_clients = serializers.IntegerField()

    total_projects = serializers.IntegerField()
    active_projects = serializers.IntegerField()
    completed_projects = serializers.IntegerField()
    delayed_projects = serializers.IntegerField()

    total_tasks = serializers.IntegerField()
    todo_tasks = serializers.IntegerField()
    in_progress_tasks = serializers.IntegerField()
    completed_tasks = serializers.IntegerField()
    overdue_tasks = serializers.IntegerField()

    total_submissions = serializers.IntegerField()
    approved_submissions = serializers.IntegerField()
    rejected_submissions = serializers.IntegerField()
    pending_submissions = serializers.IntegerField()

    total_teams = serializers.IntegerField()
    active_teams = serializers.IntegerField()

    total_workflows = serializers.IntegerField()
    completed_workflows = serializers.IntegerField()


class ChartDataSerializer(serializers.Serializer):

    label = serializers.CharField()
    value = serializers.IntegerField()


class ProjectPerformanceSerializer(serializers.Serializer):

    project_id = serializers.IntegerField()
    project_name = serializers.CharField()
    project_code = serializers.CharField()
    status = serializers.CharField()
    progress = serializers.IntegerField()
    total_tasks = serializers.IntegerField()
    completed_tasks = serializers.IntegerField()


class TeamPerformanceSerializer(serializers.Serializer):

    team_id = serializers.IntegerField()
    team_name = serializers.CharField()
    department_name = serializers.CharField()
    total_members = serializers.IntegerField()
    total_tasks = serializers.IntegerField()
    completed_tasks = serializers.IntegerField()


class EmployeePerformanceSerializer(serializers.Serializer):

    employee_id = serializers.IntegerField()
    employee_name = serializers.CharField()
    employee_code = serializers.CharField()
    total_tasks = serializers.IntegerField()
    completed_tasks = serializers.IntegerField()
    pending_tasks = serializers.IntegerField()


class SubmissionAnalyticsSerializer(serializers.Serializer):

    status = serializers.CharField()
    count = serializers.IntegerField()

from .models import ReportExport


class ReportExportSerializer(serializers.ModelSerializer):

    generated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportExport
        fields = "__all__"
        read_only_fields = "__all__"

    def get_generated_by_name(self, obj):
        if not obj.generated_by:
            return None

        return (
            obj.generated_by.get_full_name()
            or obj.generated_by.username
        )    