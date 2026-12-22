from django.conf import settings
from django.db import models


class ReportExport(models.Model):

    REPORT_TYPES = [
        ("DASHBOARD", "Dashboard Summary"),
        ("PROJECT", "Project Performance"),
        ("TEAM", "Team Performance"),
        ("EMPLOYEE", "Employee Performance"),
        ("TASK", "Task Analytics"),
        ("SUBMISSION", "Submission Analytics"),
        ("WORKFLOW", "Workflow Analytics"),
    ]

    EXPORT_FORMATS = [
        ("PDF", "PDF"),
        ("EXCEL", "Excel"),
        ("CSV", "CSV"),
    ]

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("COMPLETED", "Completed"),
        ("FAILED", "Failed"),
    ]

    generated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="generated_reports"
    )

    report_type = models.CharField(
        max_length=20,
        choices=REPORT_TYPES,
        db_index=True
    )

    export_format = models.CharField(
        max_length=10,
        choices=EXPORT_FORMATS
    )

    start_date = models.DateField(
        null=True,
        blank=True
    )

    end_date = models.DateField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default="PENDING",
        db_index=True
    )

    file = models.FileField(
        upload_to="reports/%Y/%m/",
        null=True,
        blank=True
    )

    error_message = models.TextField(
        blank=True
    )

    generated_at = models.DateTimeField(
        auto_now_add=True
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        db_table = "report_exports"
        ordering = ["-generated_at"]

    def __str__(self):
        return (
            f"{self.get_report_type_display()} - "
            f"{self.export_format} - {self.status}"
        )