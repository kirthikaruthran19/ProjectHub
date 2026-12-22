from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models

class TimeEntry(models.Model):
    STATUS_CHOICES = [
        ("DRAFT", "Draft"),
        ("SUBMITTED", "Submitted"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
    ]

    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="timesheet_entries",
    )
    work_date = models.DateField(db_index=True)
    project = models.ForeignKey(
        "projects.Project",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="time_entries",
    )
    task = models.ForeignKey(
        "tasks.Task",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="time_entries",
    )
    hours = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0.01), MaxValueValidator(24)],
    )
    description = models.TextField()
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default="DRAFT", db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "timesheet_entries"
        ordering = ["-work_date", "-created_at"]
        indexes = [models.Index(fields=["employee", "-work_date"], name="timesheet_emp_date_idx")]

    def __str__(self):
        return f"{self.employee.username} - {self.work_date} - {self.hours}h"
