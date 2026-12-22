from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import (
    WorkflowTemplate,
    WorkflowStage,
    ProjectWorkflow,
    WorkflowStageExecution,
    WorkflowActivity,
)

from .serializers import (
    WorkflowTemplateSerializer,
    WorkflowStageSerializer,
    ProjectWorkflowSerializer,
    WorkflowStageExecutionSerializer,
    WorkflowActivitySerializer,
)

from .permissions import IsProjectHubAdmin

from .activity_services import (
    workflow_snapshot,
    stage_execution_snapshot,
    log_workflow_activity,
    log_workflow_update,
    log_stage_activity,
)


# ============================================================
# COMMON WORKFLOW CONSTANTS
# ============================================================

COMPLETED_STAGE_STATUSES = [
    "APPROVED",
    "COMPLETED",
    "SKIPPED",
]


# ============================================================
# WORKFLOW TEMPLATE VIEWSET
# ============================================================


class WorkflowTemplateViewSet(viewsets.ModelViewSet):

    serializer_class = WorkflowTemplateSerializer
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    queryset = WorkflowTemplate.objects.prefetch_related(
        "stages"
    ).select_related(
        "created_by"
    )

    def get_queryset(self):

        queryset = super().get_queryset()

        search = self.request.query_params.get("search")
        active = self.request.query_params.get("is_active")

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(code__icontains=search)
            )

        if active in ["true", "false"]:
            queryset = queryset.filter(
                is_active=(active == "true")
            )

        return queryset

    def perform_create(self, serializer):

        serializer.save(
            created_by=self.request.user
        )

    def perform_update(self, serializer):

        template = self.get_object()

        if ProjectWorkflow.objects.filter(
            template=template,
            status="ACTIVE"
        ).exists():

            raise ValidationError(
                "Cannot update a template currently used by an active workflow."
            )

        serializer.save()


# ============================================================
# WORKFLOW STAGE VIEWSET
# ============================================================


class WorkflowStageViewSet(viewsets.ModelViewSet):

    serializer_class = WorkflowStageSerializer
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    queryset = WorkflowStage.objects.select_related(
        "template",
        "default_department"
    )

    def get_queryset(self):

        queryset = super().get_queryset()

        template_id = self.request.query_params.get("template")
        search = self.request.query_params.get("search")

        if template_id:
            queryset = queryset.filter(
                template_id=template_id
            )

        if search:
            queryset = queryset.filter(
                name__icontains=search
            )

        return queryset

    def perform_create(self, serializer):

        template = serializer.validated_data["template"]

        if not template.is_active:
            raise ValidationError(
                "Cannot add stages to an inactive workflow template."
            )

        if ProjectWorkflow.objects.filter(
            template=template,
            status="ACTIVE"
        ).exists():

            raise ValidationError(
                "Cannot modify stages while this template has an active workflow."
            )

        serializer.save()

    def perform_update(self, serializer):

        stage = self.get_object()

        if ProjectWorkflow.objects.filter(
            template=stage.template,
            status="ACTIVE"
        ).exists():

            raise ValidationError(
                "Cannot update stages while this template has an active workflow."
            )

        serializer.save()

    def perform_destroy(self, instance):

        if WorkflowStageExecution.objects.filter(
            stage=instance
        ).exists():

            raise ValidationError(
                "This stage has already been used in a workflow and cannot be deleted."
            )

        instance.delete()


# ============================================================
# PROJECT WORKFLOW VIEWSET
# ============================================================


class ProjectWorkflowViewSet(viewsets.ModelViewSet):

    serializer_class = ProjectWorkflowSerializer
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    queryset = ProjectWorkflow.objects.select_related(
        "project",
        "template",
        "created_by"
    ).prefetch_related(
        "executions",
        "activities"
    ).annotate(
        total_stages=Count(
            "executions",
            distinct=True
        )
    )

    def get_queryset(self):

        queryset = super().get_queryset()

        search = self.request.query_params.get("search")
        project_id = self.request.query_params.get("project")
        template_id = self.request.query_params.get("template")
        workflow_status = self.request.query_params.get("status")

        if search:

            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(project__project_name__icontains=search)
                | Q(project__project_code__icontains=search)
            )

        if project_id:
            queryset = queryset.filter(
                project_id=project_id
            )

        if template_id:
            queryset = queryset.filter(
                template_id=template_id
            )

        if workflow_status:
            queryset = queryset.filter(
                status=workflow_status
            )

        return queryset

    def perform_create(self, serializer):

        serializer.save(
            created_by=self.request.user
        )

    def perform_update(self, serializer):

        workflow = self.get_object()

        old_value = workflow_snapshot(workflow)

        if workflow.status in [
            "COMPLETED",
            "CANCELLED"
        ]:

            raise ValidationError(
                "Completed or cancelled workflows cannot be edited."
            )

        updated_workflow = serializer.save()

        log_workflow_update(
            workflow=updated_workflow,
            performed_by=self.request.user,
            old_value=old_value,
        )

    def destroy(self, request, *args, **kwargs):

        return Response(
            {
                "detail": (
                    "Permanent workflow deletion is disabled. "
                    "Cancel the workflow instead."
                )
            },
            status=status.HTTP_409_CONFLICT
        )

    # ========================================================
    # COMMON HELPER: GET STAGE EXECUTION
    # ========================================================

    def _get_execution(self, workflow, stage_id):

        try:

            return WorkflowStageExecution.objects.select_for_update().select_related(
                "stage",
                "workflow",
                "assigned_department",
                "assigned_team",
                "assigned_employee__user",
                "updated_by"
            ).get(
                pk=stage_id,
                workflow=workflow
            )

        except WorkflowStageExecution.DoesNotExist:

            return None

    # ========================================================
    # COMMON HELPER: CHECK PREVIOUS MANDATORY STAGES
    # ========================================================

    def _check_previous_stages(self, workflow, execution):

        previous_stages = WorkflowStageExecution.objects.filter(
            workflow=workflow,
            stage__sequence__lt=execution.stage.sequence,
            stage__is_mandatory=True
        ).exclude(
            status__in=COMPLETED_STAGE_STATUSES
        )

        if previous_stages.exists():

            raise ValidationError(
                "Complete the previous mandatory stages before proceeding."
            )

    # ========================================================
    # WORKFLOW DETAILS
    # ========================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="details"
    )
    def details(self, request, pk=None):

        workflow = self.get_object()

        serializer = self.get_serializer(workflow)

        executions = WorkflowStageExecution.objects.filter(
            workflow=workflow
        ).select_related(
            "stage",
            "assigned_department",
            "assigned_team",
            "assigned_employee__user",
            "updated_by"
        ).order_by(
            "stage__sequence"
        )

        return Response({
            "workflow": serializer.data,
            "stages": WorkflowStageExecutionSerializer(
                executions,
                many=True
            ).data,
        })

    # ========================================================
    # START WORKFLOW
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="start"
    )
    @transaction.atomic
    def start(self, request, pk=None):

        workflow = self.get_object()

        if workflow.status != "DRAFT":

            raise ValidationError(
                "Only draft workflows can be started."
            )

        if not workflow.template.is_active:

            raise ValidationError(
                "The selected workflow template is inactive."
            )

        stages = list(
            workflow.template.stages.select_related(
                "default_department"
            ).order_by(
                "sequence"
            )
        )

        if not stages:

            raise ValidationError(
                "Add at least one stage before starting this workflow."
            )

        if WorkflowStageExecution.objects.filter(
            workflow=workflow
        ).exists():

            raise ValidationError(
                "Workflow stages have already been initialized."
            )

        old_value = workflow_snapshot(workflow)

        if not workflow.start_date:

            workflow.start_date = timezone.localdate()

        for stage in stages:

            WorkflowStageExecution.objects.create(
                workflow=workflow,
                stage=stage,
                assigned_department=stage.default_department,
                status="PENDING",
                progress=0,
            )

        workflow.status = "ACTIVE"

        workflow.save()

        log_workflow_activity(
            workflow=workflow,
            performed_by=request.user,
            action="STARTED",
            description="Project workflow started.",
            old_value=old_value,
            new_value=workflow_snapshot(workflow),
        )

        return Response(
            {
                "message": "Workflow started successfully.",
                "workflow": self.get_serializer(workflow).data,
            },
            status=status.HTTP_200_OK
        )

    # ========================================================
    # STAGE EXECUTION LIST
    # ========================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="stages"
    )
    def stages(self, request, pk=None):

        workflow = self.get_object()

        executions = WorkflowStageExecution.objects.filter(
            workflow=workflow
        ).select_related(
            "stage",
            "assigned_department",
            "assigned_team",
            "assigned_employee__user",
            "updated_by"
        ).order_by(
            "stage__sequence"
        )

        return Response(
            WorkflowStageExecutionSerializer(
                executions,
                many=True
            ).data
        )

    # ========================================================
    # UPDATE STAGE
    # ========================================================

    @action(
        detail=True,
        methods=["patch"],
        url_path=r"stages/(?P<stage_id>[^/.]+)"
    )
    @transaction.atomic
    def update_stage(
        self,
        request,
        pk=None,
        stage_id=None
    ):

        workflow = self.get_object()

        if workflow.status != "ACTIVE":

            raise ValidationError(
                "Stages can only be updated in an active workflow."
            )

        execution = self._get_execution(
            workflow,
            stage_id
        )

        if execution is None:

            return Response(
                {"detail": "Workflow stage not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if execution.status in COMPLETED_STAGE_STATUSES:

            raise ValidationError(
                "This stage is already completed and cannot be edited."
            )

        requested_status = request.data.get(
            "status",
            execution.status
        )

        # Approval and completion must use dedicated endpoints.
        protected_statuses = [
            "APPROVED",
            "COMPLETED",
            "REJECTED",
            "SKIPPED",
        ]

        if requested_status in protected_statuses:

            raise ValidationError({
                "status": (
                    "Use the dedicated approval, rejection, "
                    "or completion endpoint for this transition."
                )
            })

        allowed_transitions = {
            "PENDING": ["PENDING", "IN_PROGRESS"],
            "IN_PROGRESS": [
                "IN_PROGRESS",
                "IN_REVIEW",
                "BLOCKED",
            ],
            "IN_REVIEW": ["IN_REVIEW"],
            "REJECTED": ["REJECTED", "IN_PROGRESS"],
            "BLOCKED": ["BLOCKED", "IN_PROGRESS"],
        }

        if requested_status not in allowed_transitions.get(
            execution.status,
            []
        ):

            raise ValidationError({
                "status": (
                    f"Invalid stage transition from "
                    f"{execution.status} to {requested_status}."
                )
            })

        # Only approval-required stages can enter IN_REVIEW.
        if (
            requested_status == "IN_REVIEW"
            and not execution.stage.requires_approval
        ):

            raise ValidationError({
                "status": (
                    "This stage does not require approval. "
                    "Complete it using the completion endpoint."
                )
            })

        # Check stage sequence before starting work or submitting for review.
        if requested_status in [
            "IN_PROGRESS",
            "IN_REVIEW"
        ]:

            self._check_previous_stages(
                workflow,
                execution
            )

        old_value = stage_execution_snapshot(
            execution
        )

        previous_status = execution.status

        serializer = WorkflowStageExecutionSerializer(
            execution,
            data=request.data,
            partial=True
        )

        serializer.is_valid(
            raise_exception=True
        )

        updated_execution = serializer.save(
            updated_by=request.user
        )

        if (
            updated_execution.status == "IN_PROGRESS"
            and not updated_execution.start_date
        ):

            updated_execution.start_date = timezone.localdate()

        if updated_execution.status == "IN_PROGRESS":

            updated_execution.completed_at = None

        if updated_execution.status in [
            "IN_REVIEW",
            "REJECTED"
        ]:

            updated_execution.progress = min(
                updated_execution.progress,
                99
            )

        updated_execution.save()

        # Record stage start separately.
        if (
            previous_status != "IN_PROGRESS"
            and updated_execution.status == "IN_PROGRESS"
        ):

            log_stage_activity(
                execution=updated_execution,
                performed_by=request.user,
                action="STAGE_STARTED",
                description="Workflow stage started.",
                old_value=old_value,
            )

        else:

            log_stage_activity(
                execution=updated_execution,
                performed_by=request.user,
                action="STAGE_UPDATED",
                description="Workflow stage details updated.",
                old_value=old_value,
            )

        return Response(
            WorkflowStageExecutionSerializer(
                updated_execution
            ).data
        )

    # ========================================================
    # COMPLETE NON-APPROVAL STAGE
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path=r"stages/(?P<stage_id>[^/.]+)/complete"
    )
    @transaction.atomic
    def complete_stage(
        self,
        request,
        pk=None,
        stage_id=None
    ):

        workflow = self.get_object()

        if workflow.status != "ACTIVE":

            raise ValidationError(
                "Only active workflows can complete stages."
            )

        execution = self._get_execution(
            workflow,
            stage_id
        )

        if execution is None:

            return Response(
                {"detail": "Workflow stage not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if execution.stage.requires_approval:

            raise ValidationError(
                "This stage requires approval. Submit it for review instead."
            )

        if execution.status != "IN_PROGRESS":

            raise ValidationError(
                "Only stages currently in progress can be completed."
            )

        self._check_previous_stages(
            workflow,
            execution
        )

        old_value = stage_execution_snapshot(
            execution
        )

        execution.status = "COMPLETED"
        execution.progress = 100
        execution.completed_at = timezone.now()
        execution.updated_by = request.user

        execution.save()

        log_stage_activity(
            execution=execution,
            performed_by=request.user,
            action="STAGE_COMPLETED",
            description="Workflow stage completed successfully.",
            old_value=old_value,
        )

        self._complete_workflow_if_finished(
            workflow,
            request.user
        )

        return Response({
            "message": "Workflow stage completed successfully.",
            "stage": WorkflowStageExecutionSerializer(
                execution
            ).data,
        })

    # ========================================================
    # APPROVE STAGE
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path=r"stages/(?P<stage_id>[^/.]+)/approve"
    )
    @transaction.atomic
    def approve_stage(
        self,
        request,
        pk=None,
        stage_id=None
    ):

        workflow = self.get_object()

        if workflow.status != "ACTIVE":

            raise ValidationError(
                "Only active workflows can have stages approved."
            )

        execution = self._get_execution(
            workflow,
            stage_id
        )

        if execution is None:

            return Response(
                {"detail": "Workflow stage not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not execution.stage.requires_approval:

            raise ValidationError(
                "This stage does not require approval."
            )

        if execution.status != "IN_REVIEW":

            raise ValidationError(
                "Only stages in review can be approved."
            )

        self._check_previous_stages(
            workflow,
            execution
        )

        old_value = stage_execution_snapshot(
            execution
        )

        execution.status = "APPROVED"
        execution.progress = 100
        execution.completed_at = timezone.now()
        execution.updated_by = request.user

        execution.save()

        log_stage_activity(
            execution=execution,
            performed_by=request.user,
            action="APPROVED",
            description="Workflow stage approved.",
            old_value=old_value,
        )

        self._complete_workflow_if_finished(
            workflow,
            request.user
        )

        return Response({
            "message": "Workflow stage approved successfully.",
            "stage": WorkflowStageExecutionSerializer(
                execution
            ).data,
        })

    # ========================================================
    # REJECT STAGE
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path=r"stages/(?P<stage_id>[^/.]+)/reject"
    )
    @transaction.atomic
    def reject_stage(
        self,
        request,
        pk=None,
        stage_id=None
    ):

        workflow = self.get_object()

        if workflow.status != "ACTIVE":

            raise ValidationError(
                "Only active workflows can have stages rejected."
            )

        execution = self._get_execution(
            workflow,
            stage_id
        )

        if execution is None:

            return Response(
                {"detail": "Workflow stage not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not execution.stage.requires_approval:

            raise ValidationError(
                "This stage does not require approval."
            )

        if execution.status != "IN_REVIEW":

            raise ValidationError(
                "Only stages in review can be rejected."
            )

        rejection_reason = request.data.get(
            "reason",
            ""
        ).strip()

        if not rejection_reason:

            raise ValidationError({
                "reason": "Please provide a rejection reason."
            })

        old_value = stage_execution_snapshot(
            execution
        )

        execution.status = "REJECTED"
        execution.completed_at = None
        execution.notes = rejection_reason
        execution.updated_by = request.user

        execution.save()

        log_stage_activity(
            execution=execution,
            performed_by=request.user,
            action="REJECTED",
            description=f"Workflow stage rejected: {rejection_reason}",
            old_value=old_value,
        )

        return Response({
            "message": "Workflow stage rejected.",
            "stage": WorkflowStageExecutionSerializer(
                execution
            ).data,
        })

    # ========================================================
    # AUTOMATIC WORKFLOW COMPLETION
    # ========================================================

    def _complete_workflow_if_finished(
        self,
        workflow,
        user
    ):

        executions = workflow.executions.all()

        if not executions.exists():
            return

        incomplete = executions.filter(
            stage__is_mandatory=True
        ).exclude(
            status__in=COMPLETED_STAGE_STATUSES
        )

        if not incomplete.exists():

            old_value = workflow_snapshot(
                workflow
            )

            workflow.status = "COMPLETED"
            workflow.actual_end_date = timezone.localdate()

            workflow.save()

            log_workflow_activity(
                workflow=workflow,
                performed_by=user,
                action="COMPLETED",
                description=(
                    "All mandatory workflow stages completed."
                ),
                old_value=old_value,
                new_value=workflow_snapshot(workflow),
            )

    # ========================================================
    # CANCEL WORKFLOW
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="cancel"
    )
    @transaction.atomic
    def cancel(self, request, pk=None):

        workflow = self.get_object()

        if workflow.status in [
            "COMPLETED",
            "CANCELLED"
        ]:

            raise ValidationError(
                "This workflow cannot be cancelled."
            )

        reason = request.data.get(
            "reason",
            ""
        ).strip()

        if not reason:

            raise ValidationError({
                "reason": "Please provide a cancellation reason."
            })

        old_value = workflow_snapshot(
            workflow
        )

        workflow.status = "CANCELLED"

        workflow.save()

        log_workflow_activity(
            workflow=workflow,
            performed_by=request.user,
            action="CANCELLED",
            description=f"Workflow cancelled: {reason}",
            old_value=old_value,
            new_value=workflow_snapshot(workflow),
        )

        return Response({
            "message": "Workflow cancelled successfully."
        })

    # ========================================================
    # ACTIVITY HISTORY
    # ========================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history"
    )
    def activity_history(self, request, pk=None):

        workflow = self.get_object()

        activities = WorkflowActivity.objects.filter(
            workflow=workflow
        ).select_related(
            "performed_by",
            "stage_execution__stage"
        ).order_by(
            "-created_at"
        )

        return Response(
            WorkflowActivitySerializer(
                activities,
                many=True
            ).data
        )
