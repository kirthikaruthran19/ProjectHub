from rest_framework import serializers

from .models import SettingsActivity


class SettingsActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    section_display = serializers.CharField(
        source="get_section_display",
        read_only=True
    )

    class Meta:
        model = SettingsActivity

        fields = [
            "id",
            "performed_by",
            "performed_by_name",
            "section",
            "section_display",
            "action",
            "description",
            "old_value",
            "new_value",
            "created_at",
        ]

        read_only_fields = fields

    def get_performed_by_name(self, obj):

        if obj.performed_by:
            return (
                obj.performed_by.get_full_name()
                or obj.performed_by.username
            )

        return "System"