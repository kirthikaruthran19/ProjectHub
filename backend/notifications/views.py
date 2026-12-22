from accounts.permissions import IsPasswordChanged

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .permissions import IsProjectHubAdmin
from .serializers import (
    NotificationRecipientSerializer,
    NotificationSerializer,
    SendNotificationSerializer,
)

User = get_user_model()



class NotificationListAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get(self, request):
        notifications = Notification.objects.filter(
            recipient=request.user
        ).select_related("recipient", "created_by")

        notification_type = request.query_params.get("type", "").strip().upper()
        if notification_type:
            valid_types = {choice[0] for choice in Notification.TYPE_CHOICES}
            if notification_type not in valid_types:
                return Response(
                    {"error": "Invalid notification type."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            notifications = notifications.filter(notification_type=notification_type)

        is_read = request.query_params.get("is_read")
        if is_read is not None:
            if is_read.lower() not in ("true", "false"):
                return Response(
                    {"error": "is_read must be true or false."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            notifications = notifications.filter(is_read=(is_read.lower() == "true"))

        search = request.query_params.get("search", "").strip()
        if search:
            notifications = notifications.filter(
                Q(title__icontains=search) | Q(message__icontains=search)
            )

        return Response({
            "count": notifications.count(),
            "results": NotificationSerializer(notifications, many=True).data,
        })



class SendNotificationAPIView(APIView):
    permission_classes = [IsAuthenticated, IsProjectHubAdmin, IsPasswordChanged]

    def post(self, request):
        serializer = SendNotificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data["recipient_mode"] == "INDIVIDUAL":
            recipients = User.objects.filter(
                id=data["recipient_id"], is_active=True
            )
        else:
            recipients = User.objects.filter(
                role=data["recipient_role"], is_active=True
            )

        recipient_ids = list(recipients.order_by("id").values_list("id", flat=True)[:5001])
        if not recipient_ids:
            return Response(
                {"error": "No active recipients found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if len(recipient_ids) > 5000:
            return Response(
                {"error": "Recipient group is too large. Narrow the recipient group."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        records = [
            Notification(
                recipient_id=recipient_id,
                title=data["title"].strip(),
                message=data["message"].strip(),
                notification_type=data["notification_type"],
                related_url=data.get("related_url", "").strip(),
                created_by=request.user,
            )
            for recipient_id in recipient_ids
        ]

        with transaction.atomic():
            created = Notification.objects.bulk_create(records, batch_size=500)

        return Response(
            {
                "message": "Notifications sent successfully.",
                "recipient_mode": data["recipient_mode"],
                "recipient_count": len(created),
                "notification_type": data["notification_type"],
            },
            status=status.HTTP_201_CREATED,
        )



class NotificationRecipientsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsProjectHubAdmin, IsPasswordChanged]

    ALLOWED_ROLES = {"ADMIN", "PROJECT_MANAGER", "PROJECT_LEAD", "TEAM_LEAD", "EMPLOYEE"}

    def get(self, request):
        role = request.query_params.get("role", "").strip().upper()
        search = request.query_params.get("search", "").strip()

        if role and role not in self.ALLOWED_ROLES:
            return Response(
                {"error": "Invalid recipient role."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        users = User.objects.filter(is_active=True).order_by(
            "first_name", "last_name", "id"
        )
        if role:
            users = users.filter(role=role)
        if search:
            users = users.filter(
                Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
            )

        # Limit the dropdown response to keep it responsive.
        users = users[:200]
        data = NotificationRecipientSerializer(users, many=True).data
        return Response({"count": len(data), "results": data})



class UnreadNotificationCountAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).count()
        return Response({"unread_count": count})



class MarkNotificationReadAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def patch(self, request, notification_id):
        notification = get_object_or_404(
            Notification, id=notification_id, recipient=request.user
        )
        if not notification.is_read:
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save(update_fields=["is_read", "read_at"])

        return Response({
            "message": "Notification marked as read.",
            "notification_id": notification.id,
            "is_read": notification.is_read,
            "read_at": notification.read_at,
        })



class MarkAllNotificationsReadAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def post(self, request):
        updated_count = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).update(is_read=True, read_at=timezone.now())
        return Response({
            "message": "All notifications marked as read.",
            "updated_count": updated_count,
        })



class NotificationDetailAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get(self, request, notification_id):
        notification = get_object_or_404(
            Notification.objects.select_related("recipient", "created_by"),
            id=notification_id,
            recipient=request.user,
        )
        return Response(NotificationSerializer(notification).data)



class NotificationHistoryAPIView(APIView):
    permission_classes = [IsAuthenticated, IsProjectHubAdmin, IsPasswordChanged]

    def get(self, request):
        notifications = Notification.objects.select_related(
            "recipient", "created_by"
        ).order_by("-created_at")

        notification_type = request.query_params.get("type", "").strip().upper()
        if notification_type:
            valid_types = {choice[0] for choice in Notification.TYPE_CHOICES}
            if notification_type not in valid_types:
                return Response(
                    {"error": "Invalid notification type."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            notifications = notifications.filter(notification_type=notification_type)

        recipient_id = request.query_params.get("recipient_id")
        if recipient_id:
            if not recipient_id.isdigit():
                return Response(
                    {"error": "recipient_id must be a positive integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            notifications = notifications.filter(recipient_id=int(recipient_id))

        search = request.query_params.get("search", "").strip()
        if search:
            notifications = notifications.filter(
                Q(title__icontains=search)
                | Q(message__icontains=search)
                | Q(recipient__email__icontains=search)
                | Q(recipient__username__icontains=search)
            )

        return Response({
            "count": notifications.count(),
            "results": NotificationSerializer(notifications, many=True).data,
        })
