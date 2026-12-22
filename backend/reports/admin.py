from django.contrib import admin
from .models import ReportExport


@admin.register(ReportExport)
class ReportExportAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "report_type",
        "export_format",
        "generated_by",
        "status",
        "generated_at",
        "completed_at",
    )

    list_filter = (
        "report_type",
        "export_format",
        "status",
        "generated_at",
    )

    search_fields = (
        "generated_by__username",
        "generated_by__email",
    )

    readonly_fields = (
        "generated_at",
        "completed_at",
    )