from rest_framework import serializers

from .models import (
    WorkflowTemplate,
    WorkflowStage,
    ProjectWorkflow,
    WorkflowStageExecution,
    WorkflowActivity,
)


# ============================================================
# WORKFLOW STAGE SERIALIZER
# ============================================================

class WorkflowStageSerializer(serializers.ModelSerializer):

    department_name = serializers.CharField(
        source="default_department.name",
        read_only=True,
        default=None
    )

    class Meta:
        model = WorkflowStage

        fields = [
            "id",
            "template",
            "name",
            "description",
            "sequence",
            "default_department",
            "department_name",
            "requires_approval",
            "is_mandatory",
            "estimated_days",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):
        value = value.strip()

        if len(value) < 2:
            raise serializers.ValidationError(
                "Stage name must contain at least 2 characters."
            )

        return value

    def validate_sequence(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Stage sequence must start from 1."
            )

        return value

    def validate_estimated_days(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Estimated days must be at least 1."
            )

        return value

    def validate(self, attrs):

        template = attrs.get(
            "template",
            getattr(self.instance, "template", None)
        )

        sequence = attrs.get(
            "sequence",
            getattr(self.instance, "sequence", None)
        )

        # Prevent duplicate sequence numbers
        if template and sequence:

            existing = WorkflowStage.objects.filter(
                template=template,
                sequence=sequence
            )

            if self.instance:
                existing = existing.exclude(
                    pk=self.instance.pk
                )

            if existing.exists():
                raise serializers.ValidationError({
                    "sequence": (
                        "This sequence number is already used "
                        "in this workflow template."
                    )
                })

        # Validate department
        department = attrs.get(
            "default_department",
            getattr(self.instance, "default_department", None)
        )

        if department and department.status != "ACTIVE":
            raise serializers.ValidationError({
                "default_department": (
                    "Select an active department."
                )
            })

        return attrs


# ============================================================
# WORKFLOW TEMPLATE SERIALIZER
# ============================================================

class WorkflowTemplateSerializer(serializers.ModelSerializer):

    stages = WorkflowStageSerializer(
        many=True,
        read_only=True
    )

    stage_count = serializers.SerializerMethodField()

    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = WorkflowTemplate

        fields = [
            "id",
            "code",
            "name",
            "description",
            "is_active",
            "stages",
            "stage_count",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_stage_count(self, obj):
        return obj.stages.count()

    def get_created_by_name(self, obj):

        if obj.created_by:
            return (
                obj.created_by.get_full_name()
                or obj.created_by.username
            )

        return None

    def validate_code(self, value):

        value = value.strip().upper()

        existing = WorkflowTemplate.objects.filter(
            code=value
        )

        if self.instance:
            existing = existing.exclude(
                pk=self.instance.pk
            )

        if existing.exists():
            raise serializers.ValidationError(
                "Workflow template code already exists."
            )

        return value

    def validate_name(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Workflow template name must contain at least 3 characters."
            )

        return value


# ============================================================
# PROJECT WORKFLOW SERIALIZER
# ============================================================

class ProjectWorkflowSerializer(serializers.ModelSerializer):

    project_name = serializers.CharField(
        source="project.project_name",
        read_only=True
    )

    project_code = serializers.CharField(
        source="project.project_code",
        read_only=True
    )

    template_name = serializers.CharField(
        source="template.name",
        read_only=True
    )

    template_code = serializers.CharField(
        source="template.code",
        read_only=True
    )

    created_by_name = serializers.SerializerMethodField()

    stage_count = serializers.SerializerMethodField()

    completed_stage_count = serializers.SerializerMethodField()

    overall_progress = serializers.SerializerMethodField()

    class Meta:
        model = ProjectWorkflow

        fields = [
            "id",
            "project",
            "project_name",
            "project_code",
            "template",
            "template_name",
            "template_code",
            "title",
            "status",
            "start_date",
            "target_end_date",
            "actual_end_date",
            "stage_count",
            "completed_stage_count",
            "overall_progress",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "status",
            "actual_end_date",
            "created_by",
            "created_at",
            "updated_at",
            "stage_count",
            "completed_stage_count",
            "overall_progress",
            "created_by_name",
        ]

    def get_created_by_name(self, obj):

        if obj.created_by:
            return (
                obj.created_by.get_full_name()
                or obj.created_by.username
            )

        return None

    def get_stage_count(self, obj):
        return obj.executions.count()

    def get_completed_stage_count(self, obj):

        return obj.executions.filter(
            status__in=[
                "APPROVED",
                "COMPLETED",
                "SKIPPED"
            ]
        ).count()

    def get_overall_progress(self, obj):

        executions = list(
            obj.executions.all()
        )

        if not executions:
            return 0

        total = sum(
            execution.progress
            for execution in executions
        )

        return round(total / len(executions))

    def validate_title(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Workflow title must contain at least 3 characters."
            )

        return value

    def validate(self, attrs):

        project = attrs.get(
            "project",
            getattr(self.instance, "project", None)
        )

        template = attrs.get(
            "template",
            getattr(self.instance, "template", None)
        )

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None)
        )

        target_end_date = attrs.get(
            "target_end_date",
            getattr(self.instance, "target_end_date", None)
        )

        # Project cannot be changed after workflow creation
        if self.instance:

            if (
                "project" in attrs
                and attrs["project"].id != self.instance.project_id
            ):
                raise serializers.ValidationError({
                    "project": (
                        "The project cannot be changed "
                        "after workflow creation."
                    )
                })

            # Template cannot be changed after workflow creation
            if (
                "template" in attrs
                and attrs["template"].id != self.instance.template_id
            ):
                raise serializers.ValidationError({
                    "template": (
                        "The workflow template cannot be changed "
                        "after workflow creation."
                    )
                })

        # Validate project status
        if project and project.status in [
            "COMPLETED",
            "CANCELLED"
        ]:
            raise serializers.ValidationError({
                "project": (
                    "Cannot create a workflow for a completed "
                    "or cancelled project."
                )
            })

        # Validate template status
        if template and not template.is_active:
            raise serializers.ValidationError({
                "template": (
                    "Select an active workflow template."
                )
            })

        # Validate workflow dates
        if start_date and target_end_date:

            if target_end_date < start_date:
                raise serializers.ValidationError({
                    "target_end_date": (
                        "Target end date cannot be before start date."
                    )
                })

        return attrs


# ============================================================
# WORKFLOW STAGE EXECUTION SERIALIZER
# ============================================================

class WorkflowStageExecutionSerializer(serializers.ModelSerializer):

    stage_name = serializers.CharField(
        source="stage.name",
        read_only=True
    )

    stage_sequence = serializers.IntegerField(
        source="stage.sequence",
        read_only=True
    )

    department_name = serializers.CharField(
        source="assigned_department.name",
        read_only=True,
        default=None
    )

    team_name = serializers.CharField(
        source="assigned_team.team_name",
        read_only=True,
        default=None
    )

    employee_name = serializers.SerializerMethodField()

    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = WorkflowStageExecution

        fields = [
            "id",
            "workflow",
            "stage",
            "stage_name",
            "stage_sequence",
            "assigned_department",
            "department_name",
            "assigned_team",
            "team_name",
            "assigned_employee",
            "employee_name",
            "status",
            "progress",
            "start_date",
            "due_date",
            "completed_at",
            "notes",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "workflow",
            "stage",
            "stage_name",
            "stage_sequence",
            "completed_at",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

    def get_employee_name(self, obj):

        if obj.assigned_employee:

            user = obj.assigned_employee.user

            return (
                user.get_full_name()
                or user.username
            )

        return None

    def get_updated_by_name(self, obj):

        if obj.updated_by:
            return (
                obj.updated_by.get_full_name()
                or obj.updated_by.username
            )

        return None

    def validate_progress(self, value):

        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )

        return value

    def validate(self, attrs):

        workflow = attrs.get(
            "workflow",
            getattr(self.instance, "workflow", None)
        )

        stage = attrs.get(
            "stage",
            getattr(self.instance, "stage", None)
        )

        department = attrs.get(
            "assigned_department",
            getattr(self.instance, "assigned_department", None)
        )

        team = attrs.get(
            "assigned_team",
            getattr(self.instance, "assigned_team", None)
        )

        employee = attrs.get(
            "assigned_employee",
            getattr(self.instance, "assigned_employee", None)
        )

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None)
        )

        due_date = attrs.get(
            "due_date",
            getattr(self.instance, "due_date", None)
        )

        progress = attrs.get(
            "progress",
            getattr(self.instance, "progress", 0)
        )

        status = attrs.get(
            "status",
            getattr(self.instance, "status", "PENDING")
        )

        # Validate workflow and stage relationship
        if workflow and stage:

            if workflow.template_id != stage.template_id:
                raise serializers.ValidationError({
                    "stage": (
                        "This stage does not belong to "
                        "the selected workflow template."
                    )
                })

        # Validate department
        if department and department.status != "ACTIVE":
            raise serializers.ValidationError({
                "assigned_department": (
                    "Select an active department."
                )
            })

        # Validate team
        if team and team.status != "ACTIVE":
            raise serializers.ValidationError({
                "assigned_team": (
                    "Select an active team."
                )
            })

        # Validate employee
        if employee:

            if (
                employee.status != "ACTIVE"
                or not employee.user.is_active
            ):
                raise serializers.ValidationError({
                    "assigned_employee": (
                        "Select an active employee."
                    )
                })

        # Validate dates
        if start_date and due_date:

            if due_date < start_date:
                raise serializers.ValidationError({
                    "due_date": (
                        "Due date cannot be before the start date."
                    )
                })

        # Validate progress and status
        if status in ["APPROVED", "COMPLETED"]:

            if progress != 100:
                raise serializers.ValidationError({
                    "progress": (
                        "Progress must be 100% before approval "
                        "or completion."
                    )
                })

        if status == "REJECTED" and progress == 100:
            raise serializers.ValidationError({
                "progress": (
                    "Rejected stages cannot have 100% progress."
                )
            })

        return attrs


# ============================================================
# WORKFLOW ACTIVITY SERIALIZER
# ============================================================

class WorkflowActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    stage_name = serializers.SerializerMethodField()

    class Meta:
        model = WorkflowActivity

        fields = [
            "id",
            "workflow",
            "stage_execution",
            "stage_name",
            "performed_by",
            "performed_by_name",
            "action",
            "description",
            "old_value",
            "new_value",
            "created_at",
        ]

        read_only_fields = fields

    def get_performed_by_name(self, obj):

        if obj.performed_by:

            return (
                obj.performed_by.get_full_name()
                or obj.performed_by.username
            )

        return None

    def get_stage_name(self, obj):

        if obj.stage_execution:
            return obj.stage_execution.stage.name

        return None

from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import WorkflowApproval, WorkflowStageExecution

User = get_user_model()


class WorkflowApprovalSerializer(serializers.ModelSerializer):

    stage_name = serializers.CharField(
        source="stage_execution.stage.name",
        read_only=True
    )

    workflow_id = serializers.IntegerField(
        source="stage_execution.workflow.id",
        read_only=True
    )

    workflow_title = serializers.CharField(
        source="stage_execution.workflow.title",
        read_only=True
    )

    project_name = serializers.CharField(
        source="stage_execution.workflow.project.project_name",
        read_only=True
    )

    requested_by_name = serializers.SerializerMethodField()

    approver_name = serializers.SerializerMethodField()

    class Meta:
        model = WorkflowApproval

        fields = [
            "id",
            "stage_execution",
            "stage_name",
            "workflow_id",
            "workflow_title",
            "project_name",
            "requested_by",
            "requested_by_name",
            "approver",
            "approver_name",
            "status",
            "request_comments",
            "review_comments",
            "requested_at",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "requested_by",
            "status",
            "review_comments",
            "requested_at",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]

    def get_requested_by_name(self, obj):
        if obj.requested_by:
            return obj.requested_by.get_full_name() or obj.requested_by.username

        return None

    def get_approver_name(self, obj):
        if obj.approver:
            return obj.approver.get_full_name() or obj.approver.username

        return None

    def validate_stage_execution(self, value):

        if not value:
            raise serializers.ValidationError(
                "Workflow stage is required."
            )

        if value.status != "IN_REVIEW":
            raise serializers.ValidationError(
                "Only stages submitted for review can have approval requests."
            )

        if not value.stage.requires_approval:
            raise serializers.ValidationError(
                "This workflow stage does not require approval."
            )

        if value.workflow.status != "ACTIVE":
            raise serializers.ValidationError(
                "Approval requests can only be created for active workflows."
            )

        existing = WorkflowApproval.objects.filter(
            stage_execution=value,
            status="PENDING"
        ).exists()

        if existing:
            raise serializers.ValidationError(
                "A pending approval request already exists for this stage."
            )

        return value

    def validate_approver(self, value):

        if not value:
            raise serializers.ValidationError(
                "Please select an approver."
            )

        if not value.is_active:
            raise serializers.ValidationError(
                "The selected approver is inactive."
            )

        allowed_roles = [
            "ADMIN",
            "PROJECT_MANAGER",
            "PROJECT_LEAD",
            "TEAM_LEAD",
        ]

        if not value.is_superuser and value.role not in allowed_roles:
            raise serializers.ValidationError(
                "The selected user is not authorized to approve workflows."
            )

        return value

    def validate(self, attrs):

        request = self.context.get("request")

        stage_execution = attrs.get("stage_execution")

        approver = attrs.get("approver")

        if request and approver and approver.id == request.user.id:
            raise serializers.ValidationError({
                "approver": "You cannot assign an approval request to yourself."
            })

        if stage_execution and stage_execution.status != "IN_REVIEW":
            raise serializers.ValidationError({
                "stage_execution": "The stage must be submitted for review."
            })

        # Project Leads may request workflow approvals only for projects
        # explicitly assigned to them.
        if request and stage_execution:
            user = request.user
            if (
                getattr(user, "role", None) == "PROJECT_LEAD"
                and stage_execution.workflow.project.project_lead_id != user.id
            ):
                raise serializers.ValidationError({
                    "stage_execution": (
                        "You can request approval only for workflows "
                        "belonging to projects assigned to you."
                    )
                })

        return attrs

    def create(self, validated_data):

        request = self.context.get("request")

        validated_data["requested_by"] = request.user

        return super().create(validated_data)
    