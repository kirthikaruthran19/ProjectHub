from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Notification

User = get_user_model()


class NotificationSerializer(serializers.ModelSerializer):
    recipient_name = serializers.SerializerMethodField()
    recipient_email = serializers.EmailField(source="recipient.email", read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            "id",
            "recipient",
            "recipient_name",
            "recipient_email",
            "title",
            "message",
            "notification_type",
            "related_url",
            "is_read",
            "created_by",
            "created_by_name",
            "created_at",
            "read_at",
        ]
        read_only_fields = fields

    def get_recipient_name(self, obj):
        return obj.recipient.get_full_name() or obj.recipient.username

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        return obj.created_by.get_full_name() or obj.created_by.username


class SendNotificationSerializer(serializers.Serializer):
    RECIPIENT_MODES = [
        ("INDIVIDUAL", "Individual"),
        ("ROLE", "Role"),
    ]
    ROLE_CHOICES = [
        ("ADMIN", "Admin"),
        ("PROJECT_MANAGER", "Project Manager"),
        ("PROJECT_LEAD", "Project Lead"),
        ("TEAM_LEAD", "Team Lead"),
        ("EMPLOYEE", "Employee"),
    ]

    recipient_mode = serializers.ChoiceField(choices=RECIPIENT_MODES)
    recipient_id = serializers.IntegerField(required=False, min_value=1)
    recipient_role = serializers.ChoiceField(choices=ROLE_CHOICES, required=False)
    title = serializers.CharField(max_length=200, trim_whitespace=True)
    message = serializers.CharField(trim_whitespace=True)
    notification_type = serializers.ChoiceField(
        choices=Notification.TYPE_CHOICES, default="INFO"
    )
    related_url = serializers.CharField(
        max_length=500, required=False, allow_blank=True
    )

    def validate(self, attrs):
        mode = attrs["recipient_mode"]
        title = attrs.get("title", "").strip()
        message = attrs.get("message", "").strip()
        related_url = attrs.get("related_url", "").strip()

        if not title:
            raise serializers.ValidationError({"title": "Notification title is required."})
        if not message:
            raise serializers.ValidationError({"message": "Notification message is required."})

        if related_url and (
            not related_url.startswith("/")
            or related_url.startswith("//")
            or "://" in related_url
        ):
            raise serializers.ValidationError({
                "related_url": "Only an internal application route is allowed."
            })

        if mode == "INDIVIDUAL":
            recipient_id = attrs.get("recipient_id")
            if not recipient_id:
                raise serializers.ValidationError({"recipient_id": "Select a recipient."})
            if attrs.get("recipient_role"):
                raise serializers.ValidationError({
                    "recipient_role": "Do not provide a role for individual delivery."
                })
            if not User.objects.filter(id=recipient_id, is_active=True).exists():
                raise serializers.ValidationError({
                    "recipient_id": "Active recipient not found."
                })

        if mode == "ROLE":
            if not attrs.get("recipient_role"):
                raise serializers.ValidationError({"recipient_role": "Select a recipient role."})
            if attrs.get("recipient_id"):
                raise serializers.ValidationError({
                    "recipient_id": "Do not provide an individual ID for role delivery."
                })

        return attrs


class NotificationRecipientSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "name", "email", "role"]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username
