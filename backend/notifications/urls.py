from django.urls import path

from .views import (
    MarkAllNotificationsReadAPIView,
    MarkNotificationReadAPIView,
    NotificationDetailAPIView,
    NotificationHistoryAPIView,
    NotificationListAPIView,
    NotificationRecipientsAPIView,
    SendNotificationAPIView,
    UnreadNotificationCountAPIView,
)

urlpatterns = [
    path("", NotificationListAPIView.as_view(), name="notification-list"),
    path("send/", SendNotificationAPIView.as_view(), name="notification-send"),
    path("recipients/", NotificationRecipientsAPIView.as_view(), name="notification-recipients"),
    path("unread-count/", UnreadNotificationCountAPIView.as_view(), name="notification-unread-count"),
    path("mark-all-read/", MarkAllNotificationsReadAPIView.as_view(), name="notification-mark-all-read"),
    path("history/", NotificationHistoryAPIView.as_view(), name="notification-history"),
    path("<int:notification_id>/read/", MarkNotificationReadAPIView.as_view(), name="notification-mark-read"),
    path("<int:notification_id>/", NotificationDetailAPIView.as_view(), name="notification-detail"),
]
