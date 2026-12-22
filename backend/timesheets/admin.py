from django.contrib import admin
from .models import TimeEntry

@admin.register(TimeEntry)
class TimeEntryAdmin(admin.ModelAdmin):
    list_display = ("id", "employee", "work_date", "project", "task", "hours", "status")
    list_filter = ("status", "work_date")
    search_fields = ("employee__username", "employee__email", "description", "task__title", "project__project_name")
    readonly_fields = ("created_at", "updated_at")
