from django.contrib import admin

from .models import (
    GeneralSettings,
    SecuritySettings,
    ChatSettings,
    SettingsActivity,
)


@admin.register(GeneralSettings)
class GeneralSettingsAdmin(admin.ModelAdmin):

    list_display = (
        "application_name",
        "company_name",
        "company_email",
        "maintenance_mode",
        "updated_at",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )


@admin.register(SecuritySettings)
class SecuritySettingsAdmin(admin.ModelAdmin):

    list_display = (
        "minimum_password_length",
        "max_login_attempts",
        "session_timeout_minutes",
        "updated_at",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )


@admin.register(ChatSettings)
class ChatSettingsAdmin(admin.ModelAdmin):

    list_display = (
        "chat_enabled",
        "individual_chat_enabled",
        "group_chat_enabled",
        "file_sharing_enabled",
        "updated_at",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

@admin.register(SettingsActivity)
class SettingsActivityAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "section",
        "action",
        "performed_by",
        "created_at",
    )

    list_filter = (
        "section",
        "action",
        "created_at",
    )

    search_fields = (
        "description",
        "performed_by__username",
        "performed_by__email",
    )

    readonly_fields = (
        "performed_by",
        "section",
        "action",
        "description",
        "old_value",
        "new_value",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
