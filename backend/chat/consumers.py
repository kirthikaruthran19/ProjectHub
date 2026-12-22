import json

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.utils import timezone

from .models import (
    Conversation,
    ConversationMember,
    Message,
    MessageReadReceipt,
    ChatActivity,
)


class ChatConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):

        self.user = self.scope["user"]

        self.conversation_id = self.scope["url_route"]["kwargs"][
            "conversation_id"
        ]

        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        conversation = await self.get_conversation()

        if not conversation:
            await self.close(code=4004)
            return

        self.conversation_group = (
            f"chat_{conversation.conversation_id.hex}"
        )

        await self.channel_layer.group_add(
            self.conversation_group,
            self.channel_name,
        )

        await self.accept()

        await self.send_json({
            "type": "connection_established",
            "conversation_id": str(
                conversation.conversation_id
            ),
            "message": "Connected to ProjectHub chat.",
        })

    async def disconnect(self, close_code):

        if hasattr(self, "conversation_group"):
            await self.channel_layer.group_discard(
                self.conversation_group,
                self.channel_name,
            )

    async def receive_json(self, content, **kwargs):

        event = content.get("type") or content.get("event")

        if event == "send_message":
            await self.handle_send_message(content)

        elif event == "typing":
            await self.handle_typing(content)

        elif event == "mark_read":
            await self.handle_mark_read(content)

        else:
            await self.send_json({
                "type": "error",
                "message": "Unsupported chat event.",
            })

    async def handle_send_message(self, content):

        message_content = content.get("content", "").strip()

        if not message_content:
            await self.send_json({
                "type": "error",
                "message": "Message content cannot be empty.",
            })
            return

        if len(message_content) > 10000:
            await self.send_json({
                "type": "error",
                "message": "Message exceeds the maximum length.",
            })
            return

        message = await self.create_message(
            message_content,
            content.get("reply_to"),
        )

        if not message:
            await self.send_json({
                "type": "error",
                "message": "Unable to send message.",
            })
            return

        await self.channel_layer.group_send(
            self.conversation_group,
            {
                "type": "chat_message",
                "message": message,
            }
        )

    async def handle_typing(self, content):

        is_typing = bool(content.get("is_typing", False))

        await self.channel_layer.group_send(
            self.conversation_group,
            {
                "type": "typing_event",
                "user_id": self.user.id,
                "username": self.user.username,
                "is_typing": is_typing,
            }
        )

    async def handle_mark_read(self, content):

        message_id = content.get("message_id")

        if not message_id:
            return

        result = await self.mark_message_read(message_id)

        if result:
            await self.channel_layer.group_send(
                self.conversation_group,
                {
                    "type": "read_receipt_event",
                    "message_id": message_id,
                    "user_id": self.user.id,
                    "read_at": result,
                }
            )

    async def chat_message(self, event):

        await self.send_json({
            "type": "new_message",
            "message": event["message"],
        })

    async def typing_event(self, event):

        # Don't send the typing event back to its sender.
        if event["user_id"] == self.user.id:
            return

        await self.send_json({
            "type": "typing",
            "user_id": event["user_id"],
            "username": event["username"],
            "is_typing": event["is_typing"],
        })

    async def read_receipt_event(self, event):

        if event["user_id"] == self.user.id:
            return

        await self.send_json({
            "type": "message_read",
            "message_id": event["message_id"],
            "user_id": event["user_id"],
            "read_at": event["read_at"],
        })

    @database_sync_to_async
    def get_conversation(self):

        return Conversation.objects.filter(
            conversation_id=self.conversation_id,
            is_active=True,
            members__user=self.user,
            members__is_active=True,
        ).first()

    @database_sync_to_async
    def create_message(self, message_content, reply_to_id=None):

        conversation = Conversation.objects.filter(
            conversation_id=self.conversation_id,
            is_active=True,
            members__user=self.user,
            members__is_active=True,
        ).first()

        if not conversation:
            return None

        from system_settings.models import ChatSettings

        settings = ChatSettings.objects.get_or_create(pk=1)[0]

        if not settings.chat_enabled:
            return None

        reply_to = None

        if reply_to_id:
            reply_to = Message.objects.filter(
                id=reply_to_id,
                conversation=conversation,
                is_deleted=False,
            ).first()

            if not reply_to:
                return None

        message = Message.objects.create(
            conversation=conversation,
            sender=self.user,
            content=message_content,
            reply_to=reply_to,
            message_type=Message.MessageType.TEXT,
        )

        conversation.last_message_at = message.created_at

        conversation.save(
            update_fields=["last_message_at"]
        )

        ChatActivity.objects.create(
            conversation=conversation,
            performed_by=self.user,
            action=ChatActivity.Action.MESSAGE_SENT,
            description="A new message was sent.",
        )

        return {
            "id": message.id,
            "message_id": str(message.message_id),
            "conversation_id": str(conversation.conversation_id),
            "sender": self.user.id,
            "sender_name": (
                self.user.get_full_name()
                or self.user.username
            ),
            "content": message.content,
            "reply_to": message.reply_to_id,
            "message_type": message.message_type,
            "created_at": message.created_at.isoformat(),
        }

    @database_sync_to_async
    def mark_message_read(self, message_id):

        conversation = Conversation.objects.filter(
            conversation_id=self.conversation_id,
            is_active=True,
            members__user=self.user,
            members__is_active=True,
        ).first()

        if not conversation:
            return None

        message = Message.objects.filter(
            id=message_id,
            conversation=conversation,
            is_deleted=False,
        ).first()

        if not message or message.sender_id == self.user.id:
            return None

        receipt, created = MessageReadReceipt.objects.get_or_create(
            message=message,
            user=self.user,
        )

        membership = ConversationMember.objects.filter(
            conversation=conversation,
            user=self.user,
            is_active=True,
        ).first()

        if membership:
            membership.last_read_at = timezone.now()
            membership.save(update_fields=["last_read_at"])

        return receipt.read_at.isoformat()