from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ChatUserSearchAPIView,
    ConversationViewSet,
    MessageViewSet,
    MessageAttachmentViewSet,
    ChatActivityViewSet,
)

router = DefaultRouter()

router.register(
    "conversations",
    ConversationViewSet,
    basename="chat-conversation"
)

router.register(
    "messages",
    MessageViewSet,
    basename="chat-message"
)

router.register(
    "attachments",
    MessageAttachmentViewSet,
    basename="chat-attachment"
)

router.register(
    "activity",
    ChatActivityViewSet,
    basename="chat-activity"
)

urlpatterns = [
    path("users/", ChatUserSearchAPIView.as_view(), name="chat-user-search"),
    path("", include(router.urls)),
]
