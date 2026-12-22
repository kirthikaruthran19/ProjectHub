from django.urls import path
from .views import EmailConfigurationStatusView, SendTestEmailView, EmailLogListView

urlpatterns = [
    path("status/", EmailConfigurationStatusView.as_view(), name="email-status"),
    path("test/", SendTestEmailView.as_view(), name="email-test"),
    path("logs/", EmailLogListView.as_view(), name="email-logs"),
]
