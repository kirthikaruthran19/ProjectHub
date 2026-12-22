import uuid

from django.conf import settings
from django.db import models


class Conversation(models.Model):

    class ConversationType(models.TextChoices):
        INDIVIDUAL = "INDIVIDUAL", "Individual"
        GROUP = "GROUP", "Group"

    conversation_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    conversation_type = models.CharField(
        max_length=20,
        choices=ConversationType.choices,
        default=ConversationType.INDIVIDUAL
    )

    name = models.CharField(
        max_length=150,
        blank=True,
        null=True
    )

    description = models.TextField(blank=True)

    group_image = models.ImageField(
        upload_to="chat/groups/",
        blank=True,
        null=True
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_conversations"
    )

    is_active = models.BooleanField(default=True)

    last_message_at = models.DateTimeField(
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "chat_conversations"
        ordering = ["-last_message_at", "-created_at"]

    def __str__(self):
        return self.name or str(self.conversation_id)


class ConversationMember(models.Model):

    class MemberRole(models.TextChoices):
        ADMIN = "ADMIN", "Group Admin"
        MEMBER = "MEMBER", "Member"

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="members"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_memberships"
    )

    member_role = models.CharField(
        max_length=20,
        choices=MemberRole.choices,
        default=MemberRole.MEMBER
    )

    joined_at = models.DateTimeField(auto_now_add=True)

    last_read_at = models.DateTimeField(
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "chat_conversation_members"

        constraints = [
            models.UniqueConstraint(
                fields=["conversation", "user"],
                name="unique_chat_member"
            )
        ]

    def __str__(self):
        return f"{self.user} - {self.conversation}"


class Message(models.Model):

    class MessageType(models.TextChoices):
        TEXT = "TEXT", "Text"
        IMAGE = "IMAGE", "Image"
        FILE = "FILE", "File"
        SYSTEM = "SYSTEM", "System"

    message_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages"
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="sent_chat_messages"
    )

    message_type = models.CharField(
        max_length=20,
        choices=MessageType.choices,
        default=MessageType.TEXT
    )

    content = models.TextField(blank=True)

    reply_to = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="replies"
    )

    is_edited = models.BooleanField(default=False)
    edited_at = models.DateTimeField(null=True, blank=True)

    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "chat_messages"
        ordering = ["created_at"]

        indexes = [
            models.Index(
                fields=["conversation", "created_at"],
                name="chat_msg_conv_date_idx"
            )
        ]

    def __str__(self):
        return f"Message {self.message_id}"


class MessageAttachment(models.Model):

    message = models.ForeignKey(
        Message,
        on_delete=models.CASCADE,
        related_name="attachments"
    )

    file = models.FileField(
        upload_to="chat/attachments/"
    )

    original_name = models.CharField(max_length=255)

    file_type = models.CharField(
        max_length=100,
        blank=True
    )

    file_size = models.PositiveBigIntegerField(default=0)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chat_message_attachments"

    def __str__(self):
        return self.original_name


class MessageReadReceipt(models.Model):

    message = models.ForeignKey(
        Message,
        on_delete=models.CASCADE,
        related_name="read_receipts"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_read_receipts"
    )

    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chat_message_read_receipts"

        constraints = [
            models.UniqueConstraint(
                fields=["message", "user"],
                name="unique_message_read_receipt"
            )
        ]


class MessageReaction(models.Model):

    message = models.ForeignKey(
        Message,
        on_delete=models.CASCADE,
        related_name="reactions"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_reactions"
    )

    reaction = models.CharField(max_length=30)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chat_message_reactions"

        constraints = [
            models.UniqueConstraint(
                fields=["message", "user", "reaction"],
                name="unique_message_reaction"
            )
        ]


class ChatActivity(models.Model):

    class Action(models.TextChoices):
        CONVERSATION_CREATED = (
            "CONVERSATION_CREATED",
            "Conversation Created"
        )
        MEMBER_ADDED = "MEMBER_ADDED", "Member Added"
        MEMBER_REMOVED = "MEMBER_REMOVED", "Member Removed"
        MESSAGE_SENT = "MESSAGE_SENT", "Message Sent"
        MESSAGE_EDITED = "MESSAGE_EDITED", "Message Edited"
        MESSAGE_DELETED = "MESSAGE_DELETED", "Message Deleted"
        GROUP_UPDATED = "GROUP_UPDATED", "Group Updated"

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.SET_NULL,
        null=True,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="chat_activities"
    )

    action = models.CharField(
        max_length=30,
        choices=Action.choices
    )

    description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chat_activities"
        ordering = ["-created_at"]