from django.contrib import admin

from .models import Project, ProjectActivity


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):

    list_display = (
        "project_code",
        "project_name",
        "client",
        "project_manager",
        "priority",
        "status",
        "progress",
        "start_date",
        "end_date",
        "created_at",
    )

    list_filter = (
        "status",
        "priority",
        "start_date",
        "end_date",
        "created_at",
    )

    search_fields = (
        "project_code",
        "project_name",
        "client__company_name",
        "project_manager__username",
        "project_manager__email",
    )

    readonly_fields = (
        "created_by",
        "created_at",
        "updated_at",
    )

    ordering = ("-created_at",)

    list_per_page = 25

    date_hierarchy = "created_at"


@admin.register(ProjectActivity)
class ProjectActivityAdmin(admin.ModelAdmin):

    list_display = (
        "project",
        "action",
        "performed_by",
        "created_at",
    )

    list_filter = (
        "action",
        "created_at",
    )

    search_fields = (
        "project__project_code",
        "project__project_name",
        "description",
        "performed_by__username",
    )

    readonly_fields = (
        "project",
        "performed_by",
        "action",
        "description",
        "old_value",
        "new_value",
        "created_at",
    )

    ordering = ("-created_at",)

    list_per_page = 30