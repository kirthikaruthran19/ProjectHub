from django.contrib import admin
from .models import EmailLog


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ("recipient", "subject", "event_type", "status", "attempts", "created_at", "sent_at")
    list_filter = ("status", "event_type", "created_at")
    search_fields = ("recipient", "subject", "error_message")
    readonly_fields = (
        "recipient", "subject", "event_type", "status", "attempts",
        "error_message", "provider_message_id", "related_object_type",
        "related_object_id", "created_by", "created_at", "sent_at", "updated_at",
    )
    ordering = ("-created_at",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
