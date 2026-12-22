from django.contrib import admin

from .models import (
    Conversation,
    ConversationMember,
    Message,
    MessageAttachment,
    MessageReadReceipt,
    MessageReaction,
    ChatActivity,
)


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "conversation_type",
        "name",
        "created_by",
        "is_active",
        "created_at",
    )
    list_filter = ("conversation_type", "is_active")
    search_fields = ("name",)


@admin.register(ConversationMember)
class ConversationMemberAdmin(admin.ModelAdmin):
    list_display = (
        "conversation",
        "user",
        "member_role",
        "is_active",
        "joined_at",
    )
    list_filter = ("member_role", "is_active")
    search_fields = ("user__email", "user__username")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "conversation",
        "sender",
        "message_type",
        "is_edited",
        "is_deleted",
        "created_at",
    )
    list_filter = ("message_type", "is_edited", "is_deleted")
    search_fields = ("content",)


admin.site.register(MessageAttachment)
admin.site.register(MessageReadReceipt)
admin.site.register(MessageReaction)
admin.site.register(ChatActivity)