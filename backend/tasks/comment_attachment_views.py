from django.shortcuts import get_object_or_404
from django.db import transaction

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from .models import (
    Task,
    TaskComment,
    TaskAttachment,
    TaskActivity,
)

from .serializers import (
    TaskCommentSerializer,
    TaskAttachmentSerializer,
)

from .permissions import IsAdminOrAssignedProjectTaskUser
# ==========================================================
# TASK COMMENTS API
# ==========================================================

class TaskCommentListCreateAPIView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminOrAssignedProjectTaskUser,
    ]

    def get(self, request, task_id):

        task = get_object_or_404(
            Task,
            pk=task_id
        )
        self.check_object_permissions(request, task)

        comments = TaskComment.objects.filter(
            task=task
        ).select_related("user")

        serializer = TaskCommentSerializer(
            comments,
            many=True
        )

        return Response({
            "count": comments.count(),
            "results": serializer.data,
        })

    @transaction.atomic
    def post(self, request, task_id):

        task = get_object_or_404(
            Task,
            pk=task_id
        )
        self.check_object_permissions(request, task)

        serializer = TaskCommentSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        comment = serializer.save(
            task=task,
            user=request.user
        )

        TaskActivity.objects.create(
            task=task,
            performed_by=request.user,
            action="COMMENT_ADDED",
            description=(
                f"Comment added by {request.user.get_full_name() or request.user.username}."
            ),
            new_value={
                "comment_id": comment.id,
                "comment": comment.comment,
            },
        )

        return Response(
            TaskCommentSerializer(
                comment,
                context={"request": request}
            ).data,
            status=status.HTTP_201_CREATED
        )


class TaskCommentDetailAPIView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminOrAssignedProjectTaskUser,
    ]

    def get_object(self, task_id, comment_id):

        return get_object_or_404(
            TaskComment.objects.select_related("task", "user"),
            pk=comment_id,
            task_id=task_id
        )

    @transaction.atomic
    def patch(self, request, task_id, comment_id):

        comment = self.get_object(
            task_id,
            comment_id
        )
        self.check_object_permissions(request, comment)

        old_comment = comment.comment

        serializer = TaskCommentSerializer(
            comment,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)

        updated_comment = serializer.save()

        if old_comment != updated_comment.comment:

            TaskActivity.objects.create(
                task=comment.task,
                performed_by=request.user,
                action="UPDATED",
                description="Task comment updated.",
                old_value={
                    "comment_id": comment.id,
                    "comment": old_comment,
                },
                new_value={
                    "comment_id": comment.id,
                    "comment": updated_comment.comment,
                },
            )

        return Response(
            TaskCommentSerializer(
                updated_comment,
                context={"request": request}
            ).data
        )

    @transaction.atomic
    def delete(self, request, task_id, comment_id):

        comment = self.get_object(
            task_id,
            comment_id
        )
        self.check_object_permissions(request, comment)

        task = comment.task

        comment_data = {
            "comment_id": comment.id,
            "comment": comment.comment,
        }

        comment.delete()

        TaskActivity.objects.create(
            task=task,
            performed_by=request.user,
            action="UPDATED",
            description="Task comment deleted.",
            old_value=comment_data,
        )

        return Response(
            {"message": "Comment deleted successfully."},
            status=status.HTTP_200_OK
        )
# ==========================================================
# TASK ATTACHMENTS API
# ==========================================================

class TaskAttachmentListCreateAPIView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminOrAssignedProjectTaskUser,
    ]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get(self, request, task_id):

        task = get_object_or_404(
            Task,
            pk=task_id
        )
        self.check_object_permissions(request, task)

        attachments = TaskAttachment.objects.filter(
            task=task
        ).select_related("uploaded_by")

        serializer = TaskAttachmentSerializer(
            attachments,
            many=True,
            context={"request": request}
        )

        return Response({
            "count": attachments.count(),
            "results": serializer.data,
        })

    @transaction.atomic
    def post(self, request, task_id):

        task = get_object_or_404(
            Task,
            pk=task_id
        )
        self.check_object_permissions(request, task)

        serializer = TaskAttachmentSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        attachment = serializer.save(
            task=task,
            uploaded_by=request.user
        )

        TaskActivity.objects.create(
            task=task,
            performed_by=request.user,
            action="UPDATED",
            description=(
                f"Attachment uploaded: {attachment.original_filename}"
            ),
            new_value={
                "attachment_id": attachment.id,
                "filename": attachment.original_filename,
                "file_size": attachment.file_size,
            },
        )

        return Response(
            TaskAttachmentSerializer(
                attachment,
                context={"request": request}
            ).data,
            status=status.HTTP_201_CREATED
        )


class TaskAttachmentDeleteAPIView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminOrAssignedProjectTaskUser,
    ]

    @transaction.atomic
    def delete(self, request, task_id, attachment_id):

        attachment = get_object_or_404(
            TaskAttachment.objects.select_related("task", "task__project"),
            pk=attachment_id,
            task_id=task_id
        )
        self.check_object_permissions(request, attachment)

        task = attachment.task

        filename = attachment.original_filename

        file_field = attachment.file

        attachment.delete()

        if file_field:
            file_field.delete(save=False)

        TaskActivity.objects.create(
            task=task,
            performed_by=request.user,
            action="UPDATED",
            description=f"Attachment deleted: {filename}",
            old_value={
                "filename": filename,
            },
        )

        return Response(
            {"message": "Attachment deleted successfully."},
            status=status.HTTP_200_OK
        )    