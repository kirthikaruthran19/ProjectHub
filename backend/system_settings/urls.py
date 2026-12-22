from django.urls import path

from .views import (
    GeneralSettingsAPIView,
    SecuritySettingsAPIView,
    ChatSettingsAPIView,
    AllSettingsAPIView,
    SettingsActivityAPIView,
)


urlpatterns = [
    path(
        "",
        AllSettingsAPIView.as_view(),
        name="all-settings"
    ),

    path(
        "general/",
        GeneralSettingsAPIView.as_view(),
        name="general-settings"
    ),

    path(
        "security/",
        SecuritySettingsAPIView.as_view(),
        name="security-settings"
    ),

    path(
        "chat/",
        ChatSettingsAPIView.as_view(),
        name="chat-settings"
    ),
    path(
    "activity-history/",
    SettingsActivityAPIView.as_view(),
    name="settings-activity-history"
),
]