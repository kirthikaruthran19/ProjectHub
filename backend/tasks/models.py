from django.conf import settings
from django.db import models


class Task(models.Model):

    STATUS_CHOICES = [
        ("TODO", "To Do"),
        ("IN_PROGRESS", "In Progress"),
        ("IN_REVIEW", "In Review"),
        ("BLOCKED", "Blocked"),
        ("COMPLETED", "Completed"),
        ("CANCELLED", "Cancelled"),
    ]

    PRIORITY_CHOICES = [
        ("LOW", "Low"),
        ("MEDIUM", "Medium"),
        ("HIGH", "High"),
        ("CRITICAL", "Critical"),
    ]

    task_code = models.CharField(max_length=30, unique=True)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    project = models.ForeignKey("projects.Project", on_delete=models.PROTECT, related_name="tasks")
    team = models.ForeignKey("teams.Team", on_delete=models.SET_NULL, null=True, blank=True, related_name="tasks")
    assigned_to = models.ForeignKey("employees.Employee", on_delete=models.PROTECT, related_name="assigned_tasks")
    assigned_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="assigned_tasks_created")
    start_date = models.DateField(null=True, blank=True)
    due_date = models.DateField()
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default="MEDIUM")
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default="TODO", db_index=True)
    progress = models.PositiveSmallIntegerField(default=0)
    estimated_hours = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    actual_hours = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="created_tasks")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "tasks"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["task_code"], name="task_code_idx"),
            models.Index(fields=["status"], name="task_status_idx"),
            models.Index(fields=["priority"], name="task_priority_idx"),
            models.Index(fields=["due_date"], name="task_due_date_idx"),
        ]

    def __str__(self):
        return f"{self.task_code} - {self.title}"


class TaskActivity(models.Model):
    ACTION_CHOICES = [
        ("CREATED", "Created"), ("UPDATED", "Updated"), ("ASSIGNED", "Assigned"),
        ("REASSIGNED", "Reassigned"), ("STATUS_CHANGED", "Status Changed"),
        ("PROGRESS_UPDATED", "Progress Updated"), ("PRIORITY_CHANGED", "Priority Changed"),
        ("COMMENT_ADDED", "Comment Added"),
    ]
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="activities")
    performed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=30, choices=ACTION_CHOICES)
    description = models.TextField()
    old_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "task_activities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.task.task_code} - {self.action}"


class TaskComment(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="comments")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="task_comments")
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "task_comments"
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.task.task_code} - Comment"


class TaskAttachment(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="attachments")
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="task_attachments")
    file = models.FileField(upload_to="task_attachments/%Y/%m/")
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveBigIntegerField(default=0)
    content_type = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "task_attachments"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.task.task_code} - {self.original_filename}"


class TaskReminderLog(models.Model):
    class ReminderType(models.TextChoices):
        DUE_TOMORROW = "DUE_TOMORROW", "Due tomorrow"
        OVERDUE = "OVERDUE", "Overdue"

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="reminder_logs")
    reminder_type = models.CharField(max_length=20, choices=ReminderType.choices)
    reminder_date = models.DateField()
    recipient_email = models.EmailField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "task_reminder_logs"
        constraints = [
            models.UniqueConstraint(fields=["task", "reminder_type", "reminder_date"], name="uniq_task_reminder_per_day")
        ]
        indexes = [
    models.Index(
        fields=["reminder_type", "reminder_date"],
        name="tsk_rem_type_date_idx"
    )
]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.task.task_code} - {self.reminder_type} - {self.reminder_date}"
