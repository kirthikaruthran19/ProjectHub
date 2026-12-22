from django.conf import settings
from django.db import models


class Submission(models.Model):

    STATUS_CHOICES = [
        ("DRAFT", "Draft"),
        ("SUBMITTED", "Submitted"),
        ("UNDER_REVIEW", "Under Review"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("REVISION_REQUIRED", "Revision Required"),
    ]

    task = models.ForeignKey(
        "tasks.Task",
        on_delete=models.PROTECT,
        related_name="submissions",
    )

    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="task_submissions",
    )

    submission_title = models.CharField(max_length=200)

    description = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="DRAFT",
        db_index=True,
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_submissions",
    )

    review_comments = models.TextField(blank=True)

    submitted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    revision_number = models.PositiveIntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "submissions"
        ordering = ["-created_at"]

    def __str__(self):
        return self.submission_title


# ======================================================
# SUBMISSION ATTACHMENT
# ======================================================

class SubmissionAttachment(models.Model):

    submission = models.ForeignKey(
        Submission,
        on_delete=models.CASCADE,
        related_name="attachments",
    )

    file = models.FileField(
        upload_to="submissions/%Y/%m/",
    )

    original_filename = models.CharField(max_length=255)

    file_size = models.PositiveBigIntegerField(default=0)

    content_type = models.CharField(
        max_length=150,
        blank=True,
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="submission_attachments",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "submission_attachments"
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_filename


# ======================================================
# SUBMISSION ACTIVITY
# ======================================================

class SubmissionActivity(models.Model):

    ACTION_CHOICES = [
        ("CREATED", "Created"),
        ("UPDATED", "Updated"),
        ("SUBMITTED", "Submitted"),
        ("REVIEW_STARTED", "Review Started"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("REVISION_REQUESTED", "Revision Requested"),
        ("RESUBMITTED", "Resubmitted"),
        ("ATTACHMENT_ADDED", "Attachment Added"),
        ("ATTACHMENT_REMOVED", "Attachment Removed"),
    ]

    submission = models.ForeignKey(
        Submission,
        on_delete=models.CASCADE,
        related_name="activities",
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="submission_activities",
    )

    action = models.CharField(
        max_length=30,
        choices=ACTION_CHOICES,
    )

    description = models.TextField()

    old_value = models.JSONField(
        null=True,
        blank=True,
    )

    new_value = models.JSONField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "submission_activities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.submission.submission_title} - {self.action}"