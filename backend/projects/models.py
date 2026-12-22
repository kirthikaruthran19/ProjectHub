from django.conf import settings
from django.db import models


class Project(models.Model):

    STATUS_CHOICES = [
        ("PLANNING", "Planning"),
        ("ACTIVE", "Active"),
        ("ON_HOLD", "On Hold"),
        ("COMPLETED", "Completed"),
        ("CANCELLED", "Cancelled"),
    ]

    PRIORITY_CHOICES = [
        ("LOW", "Low"),
        ("MEDIUM", "Medium"),
        ("HIGH", "High"),
        ("CRITICAL", "Critical"),
    ]

    # ==========================================
    # BASIC INFORMATION
    # ==========================================

    project_code = models.CharField(
        max_length=30,
        unique=True
    )

    project_name = models.CharField(
        max_length=200
    )

    description = models.TextField(
        blank=True
    )

    # ==========================================
    # CLIENT RELATIONSHIP
    # ==========================================

    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.PROTECT,
        related_name="projects"
    )

    # ==========================================
    # PROJECT MANAGER
    # ==========================================

    project_manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="managed_projects"
    )

    # ==========================================
    # PROJECT LEAD
    # ==========================================

    project_lead = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="project_lead_projects"
    )

    # ==========================================
    # PROJECT TIMELINE
    # ==========================================

    start_date = models.DateField()

    end_date = models.DateField()

    # ==========================================
    # FINANCIAL INFORMATION
    # ==========================================

    budget = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=0
    )

    # ==========================================
    # PROJECT STATUS
    # ==========================================

    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default="MEDIUM"
    )

    status = models.CharField(
        max_length=12,
        choices=STATUS_CHOICES,
        default="PLANNING",
        db_index=True
    )

    progress = models.PositiveSmallIntegerField(
        default=0
    )

    # ==========================================
    # AUDIT INFORMATION
    # ==========================================

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_projects"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    # ==========================================
    # META
    # ==========================================

    class Meta:
        db_table = "projects"

        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["project_code"],
                name="project_code_idx"
            ),
            models.Index(
                fields=["status"],
                name="project_status_idx"
            ),
            models.Index(
                fields=["client"],
                name="project_client_idx"
            ),
        ]

        verbose_name = "Project"
        verbose_name_plural = "Projects"

    def __str__(self):
        return f"{self.project_name} ({self.project_code})"


# =====================================================
# PROJECT ACTIVITY HISTORY
# =====================================================

class ProjectActivity(models.Model):

    ACTION_CHOICES = [
        ("CREATED", "Created"),
        ("UPDATED", "Updated"),
        ("STATUS_CHANGED", "Status Changed"),

        # Project Manager Activities
        ("MANAGER_ASSIGNED", "Project Manager Assigned"),
        ("MANAGER_CHANGED", "Project Manager Changed"),
        ("MANAGER_REMOVED", "Project Manager Removed"),

        # Project Lead Activities
        ("PROJECT_LEAD_ASSIGNED", "Project Lead Assigned"),
        ("PROJECT_LEAD_CHANGED", "Project Lead Changed"),
        ("PROJECT_LEAD_REMOVED", "Project Lead Removed"),

        # Other Activities
        ("PROGRESS_UPDATED", "Progress Updated"),
    ]

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="project_activities"
    )

    action = models.CharField(
        max_length=30,
        choices=ACTION_CHOICES
    )

    description = models.TextField()

    old_value = models.JSONField(
        null=True,
        blank=True
    )

    new_value = models.JSONField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        db_table = "project_activities"

        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["project", "-created_at"],
                name="project_activity_idx"
            ),
        ]

        verbose_name = "Project Activity"
        verbose_name_plural = "Project Activities"

    def __str__(self):
        return f"{self.project.project_name} - {self.action}"