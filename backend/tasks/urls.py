from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import TaskViewSet

from .comment_attachment_views import (
    TaskCommentListCreateAPIView,
    TaskCommentDetailAPIView,
    TaskAttachmentListCreateAPIView,
    TaskAttachmentDeleteAPIView,
)


router = DefaultRouter()

router.register(
    r"",
    TaskViewSet,
    basename="task"
)


urlpatterns = [
    # Existing Task CRUD and custom APIs
    path("", include(router.urls)),

    # Task Comments
    path(
        "<int:task_id>/comments/",
        TaskCommentListCreateAPIView.as_view(),
        name="task-comments"
    ),

    path(
        "<int:task_id>/comments/<int:comment_id>/",
        TaskCommentDetailAPIView.as_view(),
        name="task-comment-detail"
    ),

    # Task Attachments
    path(
        "<int:task_id>/attachments/",
        TaskAttachmentListCreateAPIView.as_view(),
        name="task-attachments"
    ),

    path(
        "<int:task_id>/attachments/<int:attachment_id>/",
        TaskAttachmentDeleteAPIView.as_view(),
        name="task-attachment-delete"
    ),
]