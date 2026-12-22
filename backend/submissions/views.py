from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.conf import settings

from email_notifications.services import send_projecthub_email
from django.utils import timezone
from django.db.models import Q

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    Submission,
    SubmissionAttachment,
    SubmissionActivity,
)

from .serializers import (
    SubmissionSerializer,
    SubmissionAttachmentSerializer,
    SubmissionActivitySerializer,
)

from .permissions import (
    IsSubmissionParticipant,
    IsSubmissionReviewer,
)

from .activity_services import (
    submission_snapshot,
    log_submission_activity,
    log_submission_update,
)



def _send_submission_email(*, recipient, subject, heading, message, submission, actor=None):
    """Queue a submission email when a valid recipient email is available."""
    if not recipient or not getattr(recipient, "email", ""):
        return None
    task = submission.task
    project = getattr(task, "project", None)
    frontend_url = getattr(settings, "FRONTEND_URL", "")
    return send_projecthub_email(
        recipient=recipient.email,
        subject=subject,
        event_type="SUBMISSION",
        heading=heading,
        message=message,
        created_by=actor,
        related_object=submission,
        context={
            "submission_title": submission.submission_title,
            "task_title": getattr(task, "title", "Task"),
            "project_name": getattr(project, "name", "ProjectHub"),
            "submission_status": submission.status,
            "review_comments": submission.review_comments,
            "action_url": f"{frontend_url.rstrip('/')}/submissions/{submission.pk}" if frontend_url else "",
        },
    )



def _submission_reviewers(submission):
    """Return distinct active project/team reviewers for a submitted task."""
    task = submission.task
    users = []
    project = getattr(task, "project", None)
    manager = getattr(project, "project_manager", None) if project else None
    project_lead = getattr(project, "project_lead", None) if project else None
    team = getattr(task, "team", None)
    team_leader = getattr(team, "team_leader", None) if team else None
    for user in (project_lead, manager, team_leader):
        if user and user.is_active and user.email and all(existing.pk != user.pk for existing in users):
            users.append(user)
    return users


# ======================================================
# SUBMISSION VIEWSET
# ======================================================


class SubmissionViewSet(viewsets.ModelViewSet):

    serializer_class = SubmissionSerializer

    permission_classes = [
        IsAuthenticated,
        IsSubmissionParticipant,
        IsPasswordChanged,
    ]

    queryset = Submission.objects.select_related(
        "task",
        "task__project",
        "task__team",
        "task__assigned_to",
        "task__assigned_to__user",
        "submitted_by",
        "reviewed_by",
    ).prefetch_related("attachments")

    # --------------------------------------------------
    # ROLE HELPERS
    # --------------------------------------------------

    def is_admin(self, user):

        return (
            user.is_superuser
            or getattr(user, "role", None) == "ADMIN"
        )

    def is_reviewer(self, user):

        return (
            self.is_admin(user)
            or getattr(user, "role", None) in [
                "PROJECT_MANAGER",
                "PROJECT_LEAD",
                "TEAM_LEAD",
            ]
        )

    def check_reviewer_access(self, submission):

        user = self.request.user

        if not self.is_reviewer(user):
            raise PermissionDenied(
                "Only authorized reviewers can perform this action."
            )

        if not self.is_admin(user):

            allowed = False

            if getattr(user, "role", None) == "PROJECT_MANAGER":
                allowed = (
                    submission.task.project.project_manager_id
                    == user.id
                )

            elif getattr(user, "role", None) == "PROJECT_LEAD":
                allowed = (
                    submission.task.project.project_lead_id
                    == user.id
                )

            elif getattr(user, "role", None) == "TEAM_LEAD":
                allowed = (
                    submission.task.team_id is not None
                    and submission.task.team.team_leader_id
                    == user.id
                )

            if not allowed:
                raise PermissionDenied(
                    "You are not authorized to review this submission."
                )

    # --------------------------------------------------
    # QUERYSET FILTERING
    # --------------------------------------------------

    def get_queryset(self):

        queryset = super().get_queryset()

        user = self.request.user

        if not user.is_authenticated:
            return queryset.none()

        if self.is_admin(user):
            return queryset

        role = getattr(user, "role", None)

        if role == "EMPLOYEE":
            return queryset.filter(
                submitted_by=user
            )

        if role == "PROJECT_MANAGER":
            return queryset.filter(
                task__project__project_manager=user
            )

        if role == "PROJECT_LEAD":
            return queryset.filter(
                task__project__project_lead=user
            )

        if role == "TEAM_LEAD":
            return queryset.filter(
                task__team__team_leader=user
            )

        return queryset.none()

    # --------------------------------------------------
    # FILTERS AND SEARCH
    # --------------------------------------------------

    def filter_queryset(self, queryset):

        queryset = super().filter_queryset(queryset)

        params = self.request.query_params

        submission_status = params.get("status")

        if submission_status:
            queryset = queryset.filter(
                status=submission_status.upper()
            )

        task_id = params.get("task")

        if task_id:
            queryset = queryset.filter(
                task_id=task_id
            )

        project_id = params.get("project")

        if project_id:
            queryset = queryset.filter(
                task__project_id=project_id
            )

        submitted_by = params.get("submitted_by")

        if submitted_by:
            queryset = queryset.filter(
                submitted_by_id=submitted_by
            )

        return queryset

    # --------------------------------------------------
    # CREATE
    # --------------------------------------------------

    def perform_create(self, serializer):

        submission = serializer.save(
            submitted_by=self.request.user
        )

        log_submission_activity(
            submission=submission,
            performed_by=self.request.user,
            action="CREATED",
            description="Submission draft created.",
            new_value=submission_snapshot(submission),
        )

    # --------------------------------------------------
    # UPDATE
    # --------------------------------------------------

    def update(self, request, *args, **kwargs):

        partial = kwargs.pop("partial", False)

        instance = self.get_object()

        if instance.status not in [
            "DRAFT",
            "REVISION_REQUIRED",
            "REJECTED",
        ]:
            raise ValidationError(
                "Only draft or returned submissions can be edited."
            )

        if (
            not self.is_admin(request.user)
            and instance.submitted_by_id != request.user.id
        ):
            raise PermissionDenied(
                "You can only edit your own submission."
            )

        old_value = submission_snapshot(instance)

        serializer = self.get_serializer(
            instance,
            data=request.data,
            partial=partial,
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():

            submission = serializer.save()

            if instance.status in [
                "REVISION_REQUIRED",
                "REJECTED",
            ]:
                submission.revision_number += 1

                submission.save(
                    update_fields=[
                        "revision_number",
                        "updated_at",
                    ]
                )

            log_submission_update(
                submission,
                request.user,
                old_value,
                "Submission details updated.",
            )

        return Response(
            self.get_serializer(submission).data
        )

    # --------------------------------------------------
    # DELETE
    # --------------------------------------------------

    def destroy(self, request, *args, **kwargs):

        submission = self.get_object()

        if submission.status != "DRAFT":
            raise ValidationError(
                "Only draft submissions can be deleted."
            )

        if (
            not self.is_admin(request.user)
            and submission.submitted_by_id != request.user.id
        ):
            raise PermissionDenied(
                "You cannot delete this submission."
            )

        submission.delete()

        return Response(
            {"message": "Draft submission deleted."},
            status=status.HTTP_200_OK,
        )

    # --------------------------------------------------
    # SUBMIT
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="submit",
    )
    @transaction.atomic
    def submit(self, request, pk=None):

        submission = self.get_object()

        if (
            not self.is_admin(request.user)
            and submission.submitted_by_id != request.user.id
        ):
            raise PermissionDenied(
                "You can only submit your own work."
            )

        if submission.status not in [
            "DRAFT",
            "REVISION_REQUIRED",
            "REJECTED",
        ]:
            raise ValidationError(
                "This submission cannot be submitted in its current status."
            )

        old_value = submission_snapshot(submission)

        submission.status = "SUBMITTED"
        submission.submitted_at = timezone.now()
        submission.reviewed_by = None
        submission.reviewed_at = None
        submission.review_comments = ""

        submission.save(
            update_fields=[
                "status",
                "submitted_at",
                "reviewed_by",
                "reviewed_at",
                "review_comments",
                "updated_at",
            ]
        )

        action_name = (
            "RESUBMITTED"
            if submission.revision_number > 1
            else "SUBMITTED"
        )

        log_submission_activity(
            submission,
            request.user,
            action_name,
            "Work submitted for review.",
            old_value,
            submission_snapshot(submission),
        )

        for reviewer in _submission_reviewers(submission):
            _send_submission_email(
                recipient=reviewer,
                subject=f"Submission requires review: {submission.submission_title}",
                heading="New submission received",
                message=f"{request.user.get_full_name() or request.user.username} submitted work for {submission.task.title} and it is ready for your review.",
                submission=submission,
                actor=request.user,
            )

        return Response({
            "message": "Submission sent for review.",
            "submission": self.get_serializer(submission).data,
        })

    # --------------------------------------------------
    # START REVIEW
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="start-review",
    )
    @transaction.atomic
    def start_review(self, request, pk=None):

        submission = self.get_object()

        self.check_reviewer_access(submission)

        if submission.status != "SUBMITTED":
            raise ValidationError(
                "Only submitted work can enter review."
            )

        old_value = submission_snapshot(submission)

        submission.status = "UNDER_REVIEW"
        submission.reviewed_by = request.user

        submission.save(
            update_fields=[
                "status",
                "reviewed_by",
                "updated_at",
            ]
        )

        log_submission_activity(
            submission,
            request.user,
            "REVIEW_STARTED",
            "Submission review started.",
            old_value,
            submission_snapshot(submission),
        )

        return Response({
            "message": "Submission review started.",
            "submission": self.get_serializer(submission).data,
        })

    # --------------------------------------------------
    # APPROVE
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="approve",
    )
    @transaction.atomic
    def approve(self, request, pk=None):

        submission = self.get_object()

        self.check_reviewer_access(submission)

        if submission.status != "UNDER_REVIEW":
            raise ValidationError(
                "Only submissions under review can be approved."
            )

        old_value = submission_snapshot(submission)

        submission.status = "APPROVED"
        submission.reviewed_by = request.user
        submission.reviewed_at = timezone.now()
        submission.review_comments = str(
            request.data.get("review_comments", "")
        ).strip()

        submission.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
                "review_comments",
                "updated_at",
            ]
        )

        log_submission_activity(
            submission,
            request.user,
            "APPROVED",
            "Submission approved.",
            old_value,
            submission_snapshot(submission),
        )

        _send_submission_email(
            recipient=submission.submitted_by,
            subject=f"Submission approved: {submission.submission_title}",
            heading="Your submission was approved",
            message=f"Your submission for {submission.task.title} has been approved.",
            submission=submission,
            actor=request.user,
        )

        return Response({
            "message": "Submission approved successfully.",
            "submission": self.get_serializer(submission).data,
        })

    # --------------------------------------------------
    # REJECT
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="reject",
    )
    @transaction.atomic
    def reject(self, request, pk=None):

        submission = self.get_object()

        self.check_reviewer_access(submission)

        if submission.status != "UNDER_REVIEW":
            raise ValidationError(
                "Only submissions under review can be rejected."
            )

        comments = str(
            request.data.get("review_comments", "")
        ).strip()

        if not comments:
            raise ValidationError({
                "review_comments": "Please provide a rejection reason."
            })

        old_value = submission_snapshot(submission)

        submission.status = "REJECTED"
        submission.reviewed_by = request.user
        submission.reviewed_at = timezone.now()
        submission.review_comments = comments

        submission.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
                "review_comments",
                "updated_at",
            ]
        )

        log_submission_activity(
            submission,
            request.user,
            "REJECTED",
            "Submission rejected.",
            old_value,
            submission_snapshot(submission),
        )

        _send_submission_email(
            recipient=submission.submitted_by,
            subject=f"Submission rejected: {submission.submission_title}",
            heading="Your submission was rejected",
            message=f"Your submission for {submission.task.title} was rejected. Please review the comments in ProjectHub.",
            submission=submission,
            actor=request.user,
        )

        return Response({
            "message": "Submission rejected.",
            "submission": self.get_serializer(submission).data,
        })

    # --------------------------------------------------
    # REQUEST REVISION
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="request-revision",
    )
    @transaction.atomic
    def request_revision(self, request, pk=None):

        submission = self.get_object()

        self.check_reviewer_access(submission)

        if submission.status != "UNDER_REVIEW":
            raise ValidationError(
                "Only submissions under review can be returned for revision."
            )

        comments = str(
            request.data.get("review_comments", "")
        ).strip()

        if not comments:
            raise ValidationError({
                "review_comments": "Please provide revision instructions."
            })

        old_value = submission_snapshot(submission)

        submission.status = "REVISION_REQUIRED"
        submission.reviewed_by = request.user
        submission.reviewed_at = timezone.now()
        submission.review_comments = comments

        submission.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
                "review_comments",
                "updated_at",
            ]
        )

        log_submission_activity(
            submission,
            request.user,
            "REVISION_REQUESTED",
            "Changes requested for this submission.",
            old_value,
            submission_snapshot(submission),
        )

        _send_submission_email(
            recipient=submission.submitted_by,
            subject=f"Revision required: {submission.submission_title}",
            heading="Changes requested for your submission",
            message=f"Please update your submission for {submission.task.title}. Review the feedback in ProjectHub.",
            submission=submission,
            actor=request.user,
        )

        return Response({
            "message": "Revision requested successfully.",
            "submission": self.get_serializer(submission).data,
        })

    # --------------------------------------------------
    # UPLOAD ATTACHMENT
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="attachments",
        parser_classes=[MultiPartParser, FormParser],
    )
    @transaction.atomic
    def upload_attachment(self, request, pk=None):

        submission = self.get_object()

        if submission.status not in [
            "DRAFT",
            "REVISION_REQUIRED",
            "REJECTED",
        ]:
            raise ValidationError(
                "Attachments cannot be added in the current submission status."
            )

        if (
            not self.is_admin(request.user)
            and submission.submitted_by_id != request.user.id
        ):
            raise PermissionDenied(
                "You cannot upload attachments to this submission."
            )

        serializer = SubmissionAttachmentSerializer(
            data={
                "file": request.FILES.get("file"),
            },
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        attachment = serializer.save(
            submission=submission,
            uploaded_by=request.user,
        )

        log_submission_activity(
            submission,
            request.user,
            "ATTACHMENT_ADDED",
            f"Attachment added: {attachment.original_filename}",
            new_value={
                "attachment_id": attachment.id,
                "filename": attachment.original_filename,
            },
        )

        return Response(
            SubmissionAttachmentSerializer(
                attachment,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )

    # --------------------------------------------------
    # DELETE ATTACHMENT
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["delete"],
        url_path=r"attachments/(?P<attachment_id>\d+)",
    )
    @transaction.atomic
    def delete_attachment(self, request, pk=None, attachment_id=None):

        submission = self.get_object()

        if submission.status not in [
            "DRAFT",
            "REVISION_REQUIRED",
            "REJECTED",
        ]:
            raise ValidationError(
                "Attachments cannot be deleted in the current status."
            )

        if (
            not self.is_admin(request.user)
            and submission.submitted_by_id != request.user.id
        ):
            raise PermissionDenied(
                "You cannot delete this attachment."
            )

        try:
            attachment = submission.attachments.get(
                pk=attachment_id
            )
        except SubmissionAttachment.DoesNotExist:
            return Response(
                {"detail": "Attachment not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        filename = attachment.original_filename

        if attachment.file:
            attachment.file.delete(save=False)

        attachment.delete()

        log_submission_activity(
            submission,
            request.user,
            "ATTACHMENT_REMOVED",
            f"Attachment removed: {filename}",
            old_value={
                "attachment_id": int(attachment_id),
                "filename": filename,
            },
        )

        return Response({
            "message": "Attachment deleted successfully."
        })

    # --------------------------------------------------
    # ACTIVITY HISTORY
    # --------------------------------------------------

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history",
    )
    def activity_history(self, request, pk=None):

        submission = self.get_object()

        activities = submission.activities.select_related(
            "performed_by"
        ).order_by("-created_at")

        serializer = SubmissionActivitySerializer(
            activities,
            many=True,
        )

        return Response({
            "count": activities.count(),
            "results": serializer.data,
        })
