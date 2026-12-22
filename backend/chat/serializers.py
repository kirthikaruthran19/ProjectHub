from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from .models import (
    Conversation,
    ConversationMember,
    Message,
    MessageAttachment,
    MessageReadReceipt,
    MessageReaction,
    ChatActivity,
)

User = get_user_model()


class ChatUserSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
        ]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username


class ConversationMemberSerializer(serializers.ModelSerializer):

    user_details = ChatUserSerializer(
        source="user",
        read_only=True
    )

    class Meta:
        model = ConversationMember
        fields = [
            "id",
            "user",
            "user_details",
            "member_role",
            "joined_at",
            "last_read_at",
            "is_active",
        ]
        read_only_fields = [
            "id",
            "joined_at",
            "last_read_at",
        ]


class ConversationSerializer(serializers.ModelSerializer):

    # "uuid" is the mobile-facing name; conversation_id remains available
    # for compatibility with existing backend consumers.
    uuid = serializers.UUIDField(
        source="conversation_id",
        read_only=True
    )

    members = ConversationMemberSerializer(
        many=True,
        read_only=True
    )

    created_by_details = ChatUserSerializer(
        source="created_by",
        read_only=True
    )

    member_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            "id",
            "uuid",
            "conversation_id",
            "conversation_type",
            "name",
            "description",
            "group_image",
            "created_by",
            "created_by_details",
            "members",
            "member_count",
            "last_message",
            "is_active",
            "last_message_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "conversation_id",
            "created_by",
            "last_message_at",
            "created_at",
            "updated_at",
        ]

    def get_member_count(self, obj):
        return obj.members.filter(is_active=True).count()

    def get_last_message(self, obj):
        message = obj.messages.select_related("sender").order_by(
            "-created_at"
        ).first()

        if not message:
            return None

        return MessageSerializer(
            message,
            context=self.context
        ).data

    def validate(self, attrs):
        conversation_type = attrs.get(
            "conversation_type",
            getattr(self.instance, "conversation_type", None)
        )

        name = attrs.get(
            "name",
            getattr(self.instance, "name", "")
        )

        if conversation_type == Conversation.ConversationType.GROUP:
            if not name or not name.strip():
                raise serializers.ValidationError({
                    "name": "Group name is required."
                })

        return attrs


class MessageAttachmentSerializer(serializers.ModelSerializer):

    file_url = serializers.SerializerMethodField()

    class Meta:
        model = MessageAttachment
        fields = [
            "id",
            "file",
            "file_url",
            "original_name",
            "file_type",
            "file_size",
            "uploaded_at",
        ]

        read_only_fields = [
            "id",
            "file_url",
            "original_name",
            "file_type",
            "file_size",
            "uploaded_at",
        ]

    def get_file_url(self, obj):
        request = self.context.get("request")

        if not obj.file:
            return None

        if request:
            return request.build_absolute_uri(obj.file.url)

        return obj.file.url


class MessageReadReceiptSerializer(serializers.ModelSerializer):

    user_details = ChatUserSerializer(
        source="user",
        read_only=True
    )

    class Meta:
        model = MessageReadReceipt
        fields = [
            "id",
            "user",
            "user_details",
            "read_at",
        ]


class MessageReactionSerializer(serializers.ModelSerializer):

    user_details = ChatUserSerializer(
        source="user",
        read_only=True
    )

    class Meta:
        model = MessageReaction
        fields = [
            "id",
            "user",
            "user_details",
            "reaction",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "created_at",
        ]


class MessageSerializer(serializers.ModelSerializer):

    sender_details = ChatUserSerializer(
        source="sender",
        read_only=True
    )

    attachments = MessageAttachmentSerializer(
        many=True,
        read_only=True
    )

    reactions = MessageReactionSerializer(
        many=True,
        read_only=True
    )

    read_receipts = MessageReadReceiptSerializer(
        many=True,
        read_only=True
    )

    reply_details = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id",
            "message_id",
            "conversation",
            "sender",
            "sender_details",
            "message_type",
            "content",
            "reply_to",
            "reply_details",
            "attachments",
            "reactions",
            "read_receipts",
            "is_edited",
            "edited_at",
            "is_deleted",
            "deleted_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "message_id",
            "sender",
            "is_edited",
            "edited_at",
            "is_deleted",
            "deleted_at",
            "created_at",
            "updated_at",
        ]

    def get_reply_details(self, obj):
        if not obj.reply_to:
            return None

        return {
            "id": obj.reply_to.id,
            "message_id": str(obj.reply_to.message_id),
            "content": (
                "This message was deleted."
                if obj.reply_to.is_deleted
                else obj.reply_to.content
            ),
            "sender": (
                obj.reply_to.sender.get_full_name()
                if obj.reply_to.sender
                else "Unknown user"
            ),
        }

    def validate(self, attrs):
        message_type = attrs.get(
            "message_type",
            Message.MessageType.TEXT
        )

        content = attrs.get("content", "").strip()

        if message_type == Message.MessageType.TEXT and not content:
            raise serializers.ValidationError({
                "content": "Message content is required."
            })

        if message_type == Message.MessageType.SYSTEM:
            raise serializers.ValidationError({
                "message_type": "System messages cannot be sent directly."
            })

        conversation = attrs.get("conversation")

        if conversation and not ConversationMember.objects.filter(
            conversation=conversation,
            user=self.context["request"].user,
            is_active=True,
        ).exists():
            raise serializers.ValidationError({
                "conversation": "You are not a member of this conversation."
            })

        reply_to = attrs.get("reply_to")

        if reply_to:
            if reply_to.is_deleted:
                raise serializers.ValidationError({
                    "reply_to": "Cannot reply to a deleted message."
                })

            if conversation and reply_to.conversation_id != conversation.id:
                raise serializers.ValidationError({
                    "reply_to": "Reply must belong to the same conversation."
                })

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]

        validated_data["sender"] = request.user

        message = super().create(validated_data)

        return message


class ChatActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ChatActivity
        fields = [
            "id",
            "conversation",
            "performed_by",
            "performed_by_name",
            "action",
            "description",
            "created_at",
        ]

    def get_performed_by_name(self, obj):
        if not obj.performed_by:
            return "Unknown user"

        return (
            obj.performed_by.get_full_name()
            or obj.performed_by.username
        )