from accounts.permissions import IsPasswordChanged

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q, Max
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    Conversation,
    ConversationMember,
    Message,
    MessageAttachment,
    MessageReadReceipt,
    MessageReaction,
    ChatActivity,
)

from .serializers import (
    ConversationSerializer,
    ConversationMemberSerializer,
    MessageSerializer,
    MessageAttachmentSerializer,
    MessageReactionSerializer,
    ChatActivitySerializer,
    ChatUserSerializer,
)

User = get_user_model()


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------


def get_membership(conversation, user):
    return ConversationMember.objects.filter(
        conversation=conversation,
        user=user,
        is_active=True,
    ).first()



def require_membership(conversation, user):
    membership = get_membership(conversation, user)

    if not membership:
        raise PermissionDenied(
            "You are not an active member of this conversation."
        )

    return membership



def require_group_admin(conversation, user):
    membership = require_membership(conversation, user)

    if (
        membership.member_role != ConversationMember.MemberRole.ADMIN
        and not user.is_superuser
    ):
        raise PermissionDenied(
            "Only group administrators can perform this action."
        )

    return membership



def log_chat_activity(
    conversation,
    user,
    action,
    description=""
):
    return ChatActivity.objects.create(
        conversation=conversation,
        performed_by=user,
        action=action,
        description=description,
    )



def get_chat_settings():
    from system_settings.models import ChatSettings

    settings, _ = ChatSettings.objects.get_or_create(pk=1)

    return settings



def chat_setting(settings, name, default):
    """Read optional ChatSettings fields safely across settings-model versions."""
    return getattr(settings, name, default)


# --------------------------------------------------
# CONVERSATION MANAGEMENT
# --------------------------------------------------


class ConversationViewSet(viewsets.ModelViewSet):

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated, IsPasswordChanged]
    lookup_field = "conversation_id"

    http_method_names = [
        "get",
        "post",
        "patch",
        "head",
        "options",
    ]

    def get_queryset(self):
        return (
            Conversation.objects.filter(
                members__user=self.request.user,
                members__is_active=True,
                is_active=True,
            )
            .distinct()
            .prefetch_related("members__user")
            .order_by("-last_message_at", "-created_at")
        )

    def retrieve(self, request, *args, **kwargs):
        conversation = self.get_object()

        require_membership(conversation, request.user)

        serializer = self.get_serializer(conversation)

        return Response(serializer.data)

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        settings = get_chat_settings()

        if not settings.chat_enabled:
            raise ValidationError("Chat is currently disabled.")

        conversation_type = request.data.get(
            "conversation_type",
            "INDIVIDUAL"
        )

        member_ids = request.data.get("member_ids", [])

        if not isinstance(member_ids, list):
            raise ValidationError({
                "member_ids": "Member IDs must be provided as a list."
            })

        if conversation_type == "INDIVIDUAL":

            if not chat_setting(settings, 'allow_individual_chat', True):
                raise ValidationError(
                    "Individual chat is disabled."
                )

            if len(member_ids) != 1:
                raise ValidationError(
                    "Individual chat requires exactly one other user."
                )

            if member_ids[0] == request.user.id:
                raise ValidationError(
                    "You cannot start a conversation with yourself."
                )

            other_user = get_object_or_404(
                User,
                pk=member_ids[0],
                is_active=True
            )

            existing = (
                Conversation.objects.filter(
                    conversation_type="INDIVIDUAL",
                    is_active=True,
                    members__user=request.user,
                    members__is_active=True,
                )
                .filter(
                    members__user=other_user,
                    members__is_active=True,
                )
                .distinct()
                .first()
            )

            if existing:
                return Response(
                    ConversationSerializer(
                        existing,
                        context={"request": request}
                    ).data,
                    status=status.HTTP_200_OK
                )

            conversation = Conversation.objects.create(
                conversation_type="INDIVIDUAL",
                created_by=request.user,
            )

            ConversationMember.objects.bulk_create([
                ConversationMember(
                    conversation=conversation,
                    user=request.user,
                    member_role="ADMIN",
                ),
                ConversationMember(
                    conversation=conversation,
                    user=other_user,
                    member_role="MEMBER",
                ),
            ])

        elif conversation_type == "GROUP":

            if not chat_setting(settings, 'allow_group_chat', True):
                raise ValidationError(
                    "Group chat is disabled."
                )

            if not chat_setting(settings, 'allow_group_creation', True):
                raise ValidationError(
                    "Group creation is disabled."
                )

            name = str(request.data.get("name", "")).strip()

            if not name:
                raise ValidationError({
                    "name": "Group name is required."
                })

            if request.user.id in member_ids:
                member_ids = [
                    item for item in member_ids
                    if item != request.user.id
                ]

            if not member_ids:
                raise ValidationError(
                    "Add at least one other group member."
                )

            if len(member_ids) + 1 > chat_setting(settings, 'max_group_members', 100):
                raise ValidationError(
                    "Maximum group member limit exceeded."
                )

            if len(member_ids) != len(set(member_ids)):
                raise ValidationError(
                    "Duplicate group members are not allowed."
                )

            users = list(
                User.objects.filter(
                    id__in=member_ids,
                    is_active=True
                )
            )

            if len(users) != len(member_ids):
                raise ValidationError(
                    "One or more users are invalid or inactive."
                )

            conversation = Conversation.objects.create(
                conversation_type="GROUP",
                name=name,
                description=request.data.get("description", ""),
                created_by=request.user,
            )

            ConversationMember.objects.create(
                conversation=conversation,
                user=request.user,
                member_role="ADMIN",
            )

            ConversationMember.objects.bulk_create([
                ConversationMember(
                    conversation=conversation,
                    user=user,
                    member_role="MEMBER",
                )
                for user in users
            ])

        else:
            raise ValidationError({
                "conversation_type": "Invalid conversation type."
            })

        log_chat_activity(
            conversation,
            request.user,
            ChatActivity.Action.CONVERSATION_CREATED,
            f"{conversation.conversation_type} conversation created."
        )

        return Response(
            ConversationSerializer(
                conversation,
                context={"request": request}
            ).data,
            status=status.HTTP_201_CREATED
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="add-members"
    )
    @transaction.atomic
    def add_members(self, request, pk=None):

        conversation = self.get_object()

        if conversation.conversation_type != "GROUP":
            raise ValidationError(
                "Members can only be added to group conversations."
            )

        require_group_admin(conversation, request.user)

        settings = get_chat_settings()

        if not chat_setting(settings, 'allow_group_creation', True):
            raise ValidationError(
                "Group member management is disabled."
            )

        member_ids = request.data.get("member_ids", [])

        if not isinstance(member_ids, list) or not member_ids:
            raise ValidationError({
                "member_ids": "Provide at least one user ID."
            })

        if len(member_ids) != len(set(member_ids)):
            raise ValidationError(
                "Duplicate user IDs are not allowed."
            )

        users = list(
            User.objects.filter(
                id__in=member_ids,
                is_active=True
            )
        )

        if len(users) != len(member_ids):
            raise ValidationError(
                "One or more users are invalid or inactive."
            )

        active_count = conversation.members.filter(
            is_active=True
        ).count()

        new_users = [
            user for user in users
            if not conversation.members.filter(
                user=user,
                is_active=True
            ).exists()
        ]

        if active_count + len(new_users) > chat_setting(settings, 'max_group_members', 100):
            raise ValidationError(
                "Maximum group member limit exceeded."
            )

        for user in new_users:
            ConversationMember.objects.update_or_create(
                conversation=conversation,
                user=user,
                defaults={
                    "is_active": True,
                    "member_role": "MEMBER",
                }
            )

            log_chat_activity(
                conversation,
                request.user,
                ChatActivity.Action.MEMBER_ADDED,
                f"{user.get_full_name() or user.username} added."
            )

        return Response({
            "message": "Group members updated successfully."
        })

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-member"
    )
    @transaction.atomic
    def remove_member(self, request, pk=None):

        conversation = self.get_object()

        if conversation.conversation_type != "GROUP":
            raise ValidationError(
                "Members can only be removed from groups."
            )

        require_group_admin(conversation, request.user)

        user_id = request.data.get("user_id")

        if not user_id:
            raise ValidationError({
                "user_id": "User ID is required."
            })

        membership = get_object_or_404(
            ConversationMember,
            conversation=conversation,
            user_id=user_id,
            is_active=True,
        )

        if membership.user_id == request.user.id:
            raise ValidationError(
                "Use the leave-group endpoint to leave the group."
            )

        membership.is_active = False
        membership.save(update_fields=["is_active"])

        log_chat_activity(
            conversation,
            request.user,
            ChatActivity.Action.MEMBER_REMOVED,
            f"{membership.user.get_full_name() or membership.user.username} removed."
        )

        return Response({
            "message": "Member removed successfully."
        })

    @action(
        detail=True,
        methods=["post"],
        url_path="leave"
    )
    def leave(self, request, pk=None):

        conversation = self.get_object()

        if conversation.conversation_type != "GROUP":
            raise ValidationError(
                "Individual conversations cannot be left."
            )

        membership = require_membership(
            conversation,
            request.user
        )

        active_admins = conversation.members.filter(
            is_active=True,
            member_role="ADMIN"
        ).count()

        if (
            membership.member_role == "ADMIN"
            and active_admins <= 1
            and conversation.members.filter(is_active=True).count() > 1
        ):
            raise ValidationError(
                "Assign another group administrator before leaving."
            )

        membership.is_active = False
        membership.save(update_fields=["is_active"])

        log_chat_activity(
            conversation,
            request.user,
            ChatActivity.Action.MEMBER_REMOVED,
            "Member left the group."
        )

        return Response({
            "message": "You left the group successfully."
        })

    @action(
        detail=True,
        methods=["patch"],
        url_path="update-group"
    )
    def update_group(self, request, pk=None):

        conversation = self.get_object()

        if conversation.conversation_type != "GROUP":
            raise ValidationError(
                "Only group conversations can be updated."
            )

        require_group_admin(conversation, request.user)

        changed = []

        if "name" in request.data:
            name = str(request.data["name"]).strip()

            if not name:
                raise ValidationError({
                    "name": "Group name cannot be empty."
                })

            conversation.name = name
            changed.append("name")

        if "description" in request.data:
            conversation.description = request.data["description"]
            changed.append("description")

        if not changed:
            raise ValidationError(
                "No group fields were provided."
            )

        conversation.save()

        log_chat_activity(
            conversation,
            request.user,
            ChatActivity.Action.GROUP_UPDATED,
            "Group details updated."
        )

        return Response(
            ConversationSerializer(
                conversation,
                context={"request": request}
            ).data
        )


# --------------------------------------------------
# MESSAGE MANAGEMENT
# --------------------------------------------------


class MessageViewSet(viewsets.ModelViewSet):

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    http_method_names = [
        "get",
        "post",
        "patch",
        "delete",
        "head",
        "options",
    ]

    def get_queryset(self):

        queryset = Message.objects.filter(
            conversation__members__user=self.request.user,
            conversation__members__is_active=True,
            conversation__is_active=True,
        ).distinct().select_related(
            "sender",
            "conversation",
            "reply_to",
        ).prefetch_related(
            "attachments",
            "reactions",
            "read_receipts",
        )

        conversation_id = self.request.query_params.get(
            "conversation"
        )

        if conversation_id:
            queryset = queryset.filter(
                conversation__conversation_id=conversation_id
            )

        return queryset

    def perform_create(self, serializer):

        conversation = serializer.validated_data["conversation"]

        require_membership(
            conversation,
            self.request.user
        )

        settings = get_chat_settings()

        if not settings.chat_enabled:
            raise ValidationError("Chat is disabled.")

        message = serializer.save(sender=self.request.user)

        conversation.last_message_at = message.created_at
        conversation.save(update_fields=["last_message_at"])

        log_chat_activity(
            conversation,
            self.request.user,
            ChatActivity.Action.MESSAGE_SENT,
            "A new message was sent."
        )

    def partial_update(self, request, *args, **kwargs):

        message = self.get_object()

        require_membership(
            message.conversation,
            request.user
        )

        settings = get_chat_settings()

        if not chat_setting(settings, 'allow_message_edit_delete', True):
            raise ValidationError(
                "Message editing is disabled."
            )

        if message.sender_id != request.user.id:
            raise PermissionDenied(
                "You can only edit your own messages."
            )

        if message.is_deleted:
            raise ValidationError(
                "Deleted messages cannot be edited."
            )

        content = request.data.get("content")

        if not isinstance(content, str) or not content.strip():
            raise ValidationError({
                "content": "Message content cannot be empty."
            })

        message.content = content.strip()
        message.is_edited = True
        message.edited_at = timezone.now()

        message.save(update_fields=[
            "content",
            "is_edited",
            "edited_at",
            "updated_at",
        ])

        log_chat_activity(
            message.conversation,
            request.user,
            ChatActivity.Action.MESSAGE_EDITED,
            "A message was edited."
        )

        return Response(
            self.get_serializer(message).data
        )

    def destroy(self, request, *args, **kwargs):

        message = self.get_object()

        require_membership(
            message.conversation,
            request.user
        )

        settings = get_chat_settings()

        if not chat_setting(settings, 'allow_message_edit_delete', True):
            raise ValidationError(
                "Message deletion is disabled."
            )

        if message.sender_id != request.user.id:
            raise PermissionDenied(
                "You can only delete your own messages."
            )

        if message.is_deleted:
            return Response(
                {"message": "Message is already deleted."},
                status=status.HTTP_200_OK
            )

        message.content = ""
        message.is_deleted = True
        message.deleted_at = timezone.now()

        message.save(update_fields=[
            "content",
            "is_deleted",
            "deleted_at",
            "updated_at",
        ])

        log_chat_activity(
            message.conversation,
            request.user,
            ChatActivity.Action.MESSAGE_DELETED,
            "A message was deleted."
        )

        return Response({
            "message": "Message deleted successfully."
        })

    @action(
        detail=True,
        methods=["post"],
        url_path="mark-read"
    )
    def mark_read(self, request, pk=None):

        message = self.get_object()

        require_membership(
            message.conversation,
            request.user
        )

        if message.sender_id == request.user.id:
            return Response({
                "message": "Own messages do not require read receipts."
            })

        MessageReadReceipt.objects.get_or_create(
            message=message,
            user=request.user,
        )

        membership = get_membership(
            message.conversation,
            request.user
        )

        membership.last_read_at = timezone.now()
        membership.save(update_fields=["last_read_at"])

        return Response({
            "message": "Message marked as read."
        })

    @action(
        detail=True,
        methods=["post"],
        url_path="react"
    )
    def react(self, request, pk=None):

        message = self.get_object()

        require_membership(
            message.conversation,
            request.user
        )

        if message.is_deleted:
            raise ValidationError(
                "Cannot react to a deleted message."
            )

        reaction = request.data.get("reaction")

        allowed_reactions = [
            "LIKE",
            "LOVE",
            "LAUGH",
            "WOW",
            "SAD",
            "CELEBRATE",
        ]

        if reaction not in allowed_reactions:
            raise ValidationError({
                "reaction": "Invalid reaction."
            })

        obj, created = MessageReaction.objects.get_or_create(
            message=message,
            user=request.user,
            reaction=reaction,
        )

        if not created:
            obj.delete()

            return Response({
                "message": "Reaction removed."
            })

        return Response(
            MessageReactionSerializer(obj).data,
            status=status.HTTP_201_CREATED
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="remove-reaction"
    )
    def remove_reaction(self, request, pk=None):

        message = self.get_object()

        require_membership(
            message.conversation,
            request.user
        )

        reaction = request.data.get("reaction")

        deleted, _ = MessageReaction.objects.filter(
            message=message,
            user=request.user,
            reaction=reaction,
        ).delete()

        return Response({
            "message": (
                "Reaction removed."
                if deleted
                else "Reaction not found."
            )
        })


# --------------------------------------------------
# ATTACHMENTS
# --------------------------------------------------


class MessageAttachmentViewSet(viewsets.GenericViewSet):

    serializer_class = MessageAttachmentSerializer
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get_queryset(self):

        return MessageAttachment.objects.filter(
            message__conversation__members__user=self.request.user,
            message__conversation__members__is_active=True,
            message__conversation__is_active=True,
        ).distinct()

    def create(self, request):

        settings = get_chat_settings()

        if not settings.chat_enabled:
            raise ValidationError("Chat is disabled.")

        if not chat_setting(settings, 'allow_file_sharing', True):
            raise ValidationError("File sharing is disabled.")

        message_id = request.data.get("message")

        message = get_object_or_404(
            Message,
            pk=message_id
        )

        require_membership(
            message.conversation,
            request.user
        )

        if message.sender_id != request.user.id:
            raise PermissionDenied(
                "You can only attach files to your own messages."
            )

        uploaded_file = request.FILES.get("file")

        if not uploaded_file:
            raise ValidationError({
                "file": "Please select a file."
            })

        if uploaded_file.size > chat_setting(settings, 'max_file_size_mb', 10) * 1024 * 1024:
            raise ValidationError({
                "file": "File exceeds the configured size limit."
            })

        allowed_extensions = {
            ".pdf",
            ".doc",
            ".docx",
            ".xls",
            ".xlsx",
            ".csv",
            ".txt",
            ".png",
            ".jpg",
            ".jpeg",
            ".zip",
        }

        import os

        extension = os.path.splitext(
            uploaded_file.name
        )[1].lower()

        if extension not in allowed_extensions:
            raise ValidationError({
                "file": "This file extension is not allowed."
            })

        attachment = MessageAttachment.objects.create(
            message=message,
            file=uploaded_file,
            original_name=uploaded_file.name,
            file_type=uploaded_file.content_type or "",
            file_size=uploaded_file.size,
        )

        return Response(
            MessageAttachmentSerializer(
                attachment,
                context={"request": request}
            ).data,
            status=status.HTTP_201_CREATED
        )

    def destroy(self, request, pk=None):

        attachment = get_object_or_404(
            self.get_queryset(),
            pk=pk
        )

        require_membership(
            attachment.message.conversation,
            request.user
        )

        if attachment.message.sender_id != request.user.id:
            raise PermissionDenied(
                "You can only remove your own attachments."
            )

        attachment.file.delete(save=False)
        attachment.delete()

        return Response(
            {"message": "Attachment deleted successfully."}
        )


# --------------------------------------------------
# CHAT ACTIVITY HISTORY
# --------------------------------------------------


class ChatActivityViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = ChatActivitySerializer
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get_queryset(self):

        return ChatActivity.objects.filter(
            conversation__members__user=self.request.user,
            conversation__members__is_active=True,
            conversation__is_active=True,
        ).distinct().select_related(
            "performed_by",
            "conversation",
        )

# ==========================================================
# CHAT USER SEARCH API
# ==========================================================


class ChatUserSearchAPIView(APIView):
    """
    Search active ProjectHub users.
    Used for individual chat and group member selection.
    """

    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get(self, request):

        search = request.query_params.get(
            "search", ""
        ).strip()

        users = User.objects.filter(
            is_active=True
        ).exclude(
            id=request.user.id
        ).order_by(
            "first_name",
            "last_name",
            "username"
        )

        # Search users
        if search:
            users = users.filter(
                Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
            )

        # Pagination
        paginator = PageNumberPagination()
        paginator.page_size = 20

        page = paginator.paginate_queryset(
            users,
            request
        )

        serializer = ChatUserSerializer(
            page,
            many=True,
            context={"request": request}
        )

        return paginator.get_paginated_response(
            serializer.data
        )
