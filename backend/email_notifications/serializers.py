from rest_framework import serializers
from .models import EmailLog


class EmailLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailLog
        fields = (
            "id", "recipient", "subject", "event_type", "status", "attempts",
            "error_message", "related_object_type", "related_object_id",
            "created_at", "sent_at",
        )
        read_only_fields = fields
