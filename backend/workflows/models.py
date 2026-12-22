from django.db import models
from django.conf import settings


class WorkflowTemplate(models.Model):
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_workflow_templates"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "workflow_templates"
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class WorkflowStage(models.Model):
    template = models.ForeignKey(
        WorkflowTemplate,
        on_delete=models.CASCADE,
        related_name="stages"
    )

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    sequence = models.PositiveSmallIntegerField()

    default_department = models.ForeignKey(
        "departments.Department",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_stages"
    )

    requires_approval = models.BooleanField(default=False)
    is_mandatory = models.BooleanField(default=True)
    estimated_days = models.PositiveSmallIntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "workflow_stages"
        ordering = ["sequence"]
        constraints = [
            models.UniqueConstraint(
                fields=["template", "sequence"],
                name="unique_workflow_template_sequence"
            )
        ]

    def __str__(self):
        return f"{self.template.code} - {self.sequence}. {self.name}"


class ProjectWorkflow(models.Model):

    STATUS_CHOICES = [
        ("DRAFT", "Draft"),
        ("ACTIVE", "Active"),
        ("ON_HOLD", "On Hold"),
        ("COMPLETED", "Completed"),
        ("CANCELLED", "Cancelled"),
    ]

    project = models.ForeignKey(
        "projects.Project",
        on_delete=models.PROTECT,
        related_name="workflows"
    )

    template = models.ForeignKey(
        WorkflowTemplate,
        on_delete=models.PROTECT,
        related_name="project_workflows"
    )

    title = models.CharField(max_length=200)

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default="DRAFT",
        db_index=True
    )

    start_date = models.DateField(null=True, blank=True)
    target_end_date = models.DateField(null=True, blank=True)
    actual_end_date = models.DateField(null=True, blank=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_project_workflows"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "project_workflows"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["status"],
                name="project_workflow_status_idx"
            )
        ]

    def __str__(self):
        return f"{self.project.project_code} - {self.title}"


class WorkflowStageExecution(models.Model):

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("IN_PROGRESS", "In Progress"),
        ("IN_REVIEW", "In Review"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("COMPLETED", "Completed"),
        ("BLOCKED", "Blocked"),
        ("SKIPPED", "Skipped"),
    ]

    workflow = models.ForeignKey(
        ProjectWorkflow,
        on_delete=models.CASCADE,
        related_name="executions"
    )

    stage = models.ForeignKey(
        WorkflowStage,
        on_delete=models.PROTECT,
        related_name="executions"
    )

    assigned_department = models.ForeignKey(
        "departments.Department",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_stage_assignments"
    )

    assigned_team = models.ForeignKey(
        "teams.Team",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_stage_assignments"
    )

    assigned_employee = models.ForeignKey(
        "employees.Employee",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_stage_assignments"
    )

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default="PENDING",
        db_index=True
    )

    progress = models.PositiveSmallIntegerField(default=0)

    start_date = models.DateField(null=True, blank=True)
    due_date = models.DateField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    notes = models.TextField(blank=True)

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_workflow_executions"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "workflow_stage_executions"
        ordering = ["stage__sequence"]
        constraints = [
            models.UniqueConstraint(
                fields=["workflow", "stage"],
                name="unique_workflow_stage_execution"
            )
        ]
        indexes = [
            models.Index(
                fields=["status"],
                name="workflow_execution_status_idx"
            )
        ]

    def __str__(self):
        return f"{self.workflow.title} - {self.stage.name}"


class WorkflowActivity(models.Model):

    ACTION_CHOICES = [
        ("CREATED", "Created"),
        ("UPDATED", "Updated"),
        ("STARTED", "Started"),
        ("STAGE_STARTED", "Stage Started"),
        ("STAGE_UPDATED", "Stage Updated"),
        ("STAGE_COMPLETED", "Stage Completed"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("ASSIGNED", "Assigned"),
        ("STATUS_CHANGED", "Status Changed"),
        ("COMPLETED", "Completed"),
        ("CANCELLED", "Cancelled"),
    ]

    workflow = models.ForeignKey(
        ProjectWorkflow,
        on_delete=models.CASCADE,
        related_name="activities"
    )

    stage_execution = models.ForeignKey(
        WorkflowStageExecution,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_activities"
    )

    action = models.CharField(
        max_length=30,
        choices=ACTION_CHOICES
    )

    description = models.TextField()

    old_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "workflow_activities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.workflow.title} - {self.action}"

class WorkflowApproval(models.Model):

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
    ]

    stage_execution = models.ForeignKey(
        "workflows.WorkflowStageExecution",
        on_delete=models.CASCADE,
        related_name="approvals"
    )

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="workflow_approval_requests"
    )

    approver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="workflow_approvals_assigned"
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING",
        db_index=True
    )

    request_comments = models.TextField(
        blank=True
    )

    review_comments = models.TextField(
        blank=True
    )

    requested_at = models.DateTimeField(
        auto_now_add=True
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "workflow_approvals"
        ordering = ["-requested_at"]

        indexes = [
            models.Index(
                fields=["status", "requested_at"],
                name="wf_approval_status_date_idx"
            ),
            models.Index(
                fields=["approver", "status"],
                name="wf_approval_approver_idx"
            ),
        ]

    def __str__(self):
        return (
            f"Approval - {self.stage_execution} "
            f"({self.status})"
        )    