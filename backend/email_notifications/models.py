from django.conf import settings
from django.db import models


class EmailLog(models.Model):
    class Status(models.TextChoices):
        QUEUED = "QUEUED", "Queued"
        SENT = "SENT", "Sent"
        FAILED = "FAILED", "Failed"

    class EventType(models.TextChoices):
        TEST = "TEST", "Test email"
        WELCOME = "WELCOME", "Welcome"
        PROJECT_ASSIGNED = "PROJECT_ASSIGNED", "Project assigned"
        TASK_ASSIGNED = "TASK_ASSIGNED", "Task assigned"
        TASK_REMINDER = "TASK_REMINDER", "Task reminder"
        SUBMISSION = "SUBMISSION", "Submission update"
        APPROVAL = "APPROVAL", "Approval update"
        GENERAL = "GENERAL", "General notification"

    recipient = models.EmailField(db_index=True)
    subject = models.CharField(max_length=255)
    event_type = models.CharField(
        max_length=32,
        choices=EventType.choices,
        default=EventType.GENERAL,
        db_index=True,
    )
    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.QUEUED,
        db_index=True,
    )
    attempts = models.PositiveSmallIntegerField(default=0)
    error_message = models.TextField(blank=True)
    provider_message_id = models.CharField(max_length=255, blank=True)
    related_object_type = models.CharField(max_length=80, blank=True)
    related_object_id = models.CharField(max_length=80, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="projecthub_email_logs",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "created_at"])]

    def __str__(self):
        return f"{self.recipient} - {self.subject} ({self.status})"
