from rest_framework import serializers
from .models import TimeEntry

class TimeEntrySerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.project_name", read_only=True, allow_null=True)
    task_title = serializers.CharField(source="task.title", read_only=True, allow_null=True)

    class Meta:
        model = TimeEntry
        fields = [
            "id", "employee", "work_date", "project", "project_name",
            "task", "task_title", "hours", "description", "status",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "employee", "status", "created_at", "updated_at"]
