from django.contrib.auth import get_user_model
from django.db import transaction
from django.conf import settings

from email_notifications.services import send_projecthub_email
from django.utils import timezone
from django.db.models import Q

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import (
    WorkflowApproval,
    WorkflowStageExecution,
    WorkflowActivity,
)

from .serializers import WorkflowApprovalSerializer


User = get_user_model()


def _send_workflow_approval_email(*, recipient, approval, subject, heading, message, actor=None):
    if not recipient or not getattr(recipient, "email", ""):
        return None
    execution = approval.stage_execution
    workflow = execution.workflow
    frontend_url = getattr(settings, "FRONTEND_URL", "")
    return send_projecthub_email(
        recipient=recipient.email,
        subject=subject,
        event_type="APPROVAL",
        heading=heading,
        message=message,
        created_by=actor,
        related_object=approval,
        context={
            "project_name": getattr(workflow.project, "name", "ProjectHub"),
            "workflow_title": workflow.title,
            "stage_name": execution.stage.name,
            "approval_status": approval.status,
            "review_comments": approval.review_comments,
            "action_url": f"{frontend_url.rstrip('/')}/approvals/{approval.pk}" if frontend_url else "",
        },
    )


class WorkflowApprovalViewSet(viewsets.ModelViewSet):

    serializer_class = WorkflowApprovalSerializer
    permission_classes = [IsAuthenticated]

    # --------------------------------------------------
    # QUERYSET
    # --------------------------------------------------

    def get_queryset(self):

        user = self.request.user

        queryset = WorkflowApproval.objects.select_related(
            "stage_execution",
            "stage_execution__stage",
            "stage_execution__workflow",
            "stage_execution__workflow__project",
            "requested_by",
            "approver",
        )

        if user.is_superuser or getattr(user, "role", None) == "ADMIN":
            pass
        else:
            queryset = queryset.filter(
                Q(requested_by=user) |
                Q(approver=user)
            )

        approval_status = self.request.query_params.get("status")

        if approval_status:
            queryset = queryset.filter(
                status=approval_status.upper()
            )

        workflow_id = self.request.query_params.get("workflow")

        if workflow_id:
            queryset = queryset.filter(
                stage_execution__workflow_id=workflow_id
            )

        stage_id = self.request.query_params.get("stage")

        if stage_id:
            queryset = queryset.filter(
                stage_execution_id=stage_id
            )

        return queryset.order_by("-requested_at")

    # --------------------------------------------------
    # AVAILABLE APPROVERS
    # --------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="available-approvers"
    )
    def available_approvers(self, request):

        user = request.user

        allowed_roles = [
            "ADMIN",
            "PROJECT_MANAGER",
            "PROJECT_LEAD",
            "TEAM_LEAD",
        ]

        if (
            not user.is_superuser
            and getattr(user, "role", None) not in allowed_roles
        ):
            raise PermissionDenied(
                "You are not authorized to view available approvers."
            )

        users = User.objects.filter(
            is_active=True,
            role__in=allowed_roles
        ).order_by(
            "first_name",
            "last_name",
            "username"
        )

        results = []

        for approver in users:

            results.append({
                "id": approver.id,
                "name": (
                    approver.get_full_name()
                    or approver.username
                ),
                "email": approver.email,
                "role": approver.role,
            })

        return Response({
            "count": len(results),
            "results": results,
        })

    # --------------------------------------------------
    # PERMISSIONS
    # --------------------------------------------------

    def _check_requester_permission(self):

        user = self.request.user

        allowed_roles = [
            "ADMIN",
            "PROJECT_MANAGER",
            "PROJECT_LEAD",
            "TEAM_LEAD",
        ]

        if (
            not user.is_superuser
            and getattr(user, "role", None) not in allowed_roles
        ):
            raise PermissionDenied(
                "You are not authorized to create workflow approval requests."
            )

    def _check_approver_permission(self, approval):

        user = self.request.user

        if not user.is_active:
            raise PermissionDenied(
                "Inactive users cannot approve workflow stages."
            )

        is_admin = (
            user.is_superuser
            or getattr(user, "role", None) == "ADMIN"
        )

        if not is_admin and approval.approver_id != user.id:
            raise PermissionDenied(
                "You are not assigned to approve this workflow stage."
            )

    # --------------------------------------------------
    # CREATE APPROVAL REQUEST
    # --------------------------------------------------

    def perform_create(self, serializer):

        self._check_requester_permission()

        serializer.save(
            requested_by=self.request.user
        )

    def create(self, request, *args, **kwargs):

        self._check_requester_permission()

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():

            approval = serializer.save(
                requested_by=request.user
            )

            WorkflowActivity.objects.create(
                workflow=approval.stage_execution.workflow,
                stage_execution=approval.stage_execution,
                performed_by=request.user,
                action="UPDATED",
                description=(
                    f"Approval requested for "
                    f"{approval.stage_execution.stage.name}."
                ),
                new_value={
                    "approval_id": approval.id,
                    "approver_id": approval.approver_id,
                    "status": approval.status,
                },
            )

            _send_workflow_approval_email(
                recipient=approval.approver,
                approval=approval,
                subject=f"Approval required: {approval.stage_execution.stage.name}",
                heading="Workflow approval requested",
                message=f"{request.user.get_full_name() or request.user.username} requested your approval for {approval.stage_execution.stage.name} in {approval.stage_execution.workflow.title}.",
                actor=request.user,
            )

        return Response(
            self.get_serializer(approval).data,
            status=status.HTTP_201_CREATED
        )

    # --------------------------------------------------
    # PENDING APPROVALS
    # --------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="pending"
    )
    def pending(self, request):

        user = request.user

        queryset = self.get_queryset().filter(
            status="PENDING"
        )

        if (
            not user.is_superuser
            and getattr(user, "role", None) != "ADMIN"
        ):
            queryset = queryset.filter(
                approver=user
            )

        serializer = self.get_serializer(
            queryset,
            many=True
        )

        return Response({
            "count": queryset.count(),
            "results": serializer.data,
        })

    # --------------------------------------------------
    # APPROVE REQUEST
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="approve"
    )
    @transaction.atomic
    def approve(self, request, pk=None):

        approval = self.get_object()

        self._check_approver_permission(approval)

        if approval.status != "PENDING":
            return Response(
                {
                    "detail": "This approval request has already been reviewed."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        execution = WorkflowStageExecution.objects.select_for_update().get(
            pk=approval.stage_execution_id
        )

        if execution.status != "IN_REVIEW":
            return Response(
                {
                    "detail": "The workflow stage is no longer awaiting review."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        workflow = execution.workflow

        if workflow.status != "ACTIVE":
            return Response(
                {
                    "detail": "Only active workflows can be approved."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        review_comments = str(
            request.data.get("review_comments", "")
        ).strip()

        old_status = execution.status

        approval.status = "APPROVED"
        approval.review_comments = review_comments
        approval.reviewed_at = timezone.now()

        approval.save(
            update_fields=[
                "status",
                "review_comments",
                "reviewed_at",
                "updated_at",
            ]
        )

        execution.status = "APPROVED"
        execution.progress = 100
        execution.completed_at = timezone.now()
        execution.updated_by = request.user

        execution.save(
            update_fields=[
                "status",
                "progress",
                "completed_at",
                "updated_by",
                "updated_at",
            ]
        )

        WorkflowActivity.objects.create(
            workflow=workflow,
            stage_execution=execution,
            performed_by=request.user,
            action="APPROVED",
            description=(
                f"{execution.stage.name} approved by "
                f"{request.user.get_full_name() or request.user.username}."
            ),
            old_value={
                "stage_status": old_status,
                "approval_status": "PENDING",
            },
            new_value={
                "stage_status": "APPROVED",
                "approval_status": "APPROVED",
                "review_comments": review_comments,
            },
        )

        self._complete_workflow_if_finished(workflow)

        _send_workflow_approval_email(
            recipient=approval.requested_by,
            approval=approval,
            subject=f"Workflow stage approved: {execution.stage.name}",
            heading="Workflow approval completed",
            message=f"Your approval request for {execution.stage.name} in {workflow.title} was approved.",
            actor=request.user,
        )

        return Response({
            "message": "Workflow stage approved successfully.",
            "approval": self.get_serializer(approval).data,
        })

    # --------------------------------------------------
    # REJECT REQUEST
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="reject"
    )
    @transaction.atomic
    def reject(self, request, pk=None):

        approval = self.get_object()

        self._check_approver_permission(approval)

        if approval.status != "PENDING":
            return Response(
                {
                    "detail": "This approval request has already been reviewed."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        execution = WorkflowStageExecution.objects.select_for_update().get(
            pk=approval.stage_execution_id
        )

        if execution.status != "IN_REVIEW":
            return Response(
                {
                    "detail": "The workflow stage is no longer awaiting review."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        workflow = execution.workflow

        if workflow.status != "ACTIVE":
            return Response(
                {
                    "detail": "Only active workflows can be rejected."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        review_comments = str(
            request.data.get("review_comments", "")
        ).strip()

        if not review_comments:
            raise ValidationError({
                "review_comments": "Please provide a rejection reason."
            })

        old_status = execution.status

        approval.status = "REJECTED"
        approval.review_comments = review_comments
        approval.reviewed_at = timezone.now()

        approval.save(
            update_fields=[
                "status",
                "review_comments",
                "reviewed_at",
                "updated_at",
            ]
        )

        execution.status = "REJECTED"
        execution.updated_by = request.user

        execution.save(
            update_fields=[
                "status",
                "updated_by",
                "updated_at",
            ]
        )

        WorkflowActivity.objects.create(
            workflow=workflow,
            stage_execution=execution,
            performed_by=request.user,
            action="REJECTED",
            description=(
                f"{execution.stage.name} rejected by "
                f"{request.user.get_full_name() or request.user.username}."
            ),
            old_value={
                "stage_status": old_status,
                "approval_status": "PENDING",
            },
            new_value={
                "stage_status": "REJECTED",
                "approval_status": "REJECTED",
                "review_comments": review_comments,
            },
        )

        _send_workflow_approval_email(
            recipient=approval.requested_by,
            approval=approval,
            subject=f"Workflow stage rejected: {execution.stage.name}",
            heading="Workflow approval rejected",
            message=f"Your approval request for {execution.stage.name} in {workflow.title} was rejected. Please review the feedback in ProjectHub.",
            actor=request.user,
        )

        return Response({
            "message": "Workflow stage rejected.",
            "approval": self.get_serializer(approval).data,
        })

    # --------------------------------------------------
    # APPROVAL HISTORY
    # --------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="history"
    )
    def history(self, request):

        queryset = self.get_queryset().exclude(
            status="PENDING"
        )

        serializer = self.get_serializer(
            queryset,
            many=True
        )

        return Response({
            "count": queryset.count(),
            "results": serializer.data,
        })

    # --------------------------------------------------
    # AUTOMATIC WORKFLOW COMPLETION
    # --------------------------------------------------

    def _complete_workflow_if_finished(self, workflow):

        executions = workflow.stage_executions.all()

        mandatory_executions = executions.filter(
            stage__is_mandatory=True
        )

        if not mandatory_executions.exists():
            return

        unfinished = mandatory_executions.exclude(
            status__in=[
                "APPROVED",
                "COMPLETED",
                "SKIPPED",
            ]
        )

        if not unfinished.exists():

            workflow.status = "COMPLETED"
            workflow.actual_end_date = timezone.localdate()

            workflow.save(
                update_fields=[
                    "status",
                    "actual_end_date",
                    "updated_at",
                ]
            )

            WorkflowActivity.objects.create(
                workflow=workflow,
                performed_by=None,
                action="COMPLETED",
                description=(
                    "All mandatory workflow stages have been completed."
                ),
            )