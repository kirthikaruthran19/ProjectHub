from rest_framework import serializers

from .models import (
    GeneralSettings,
    SecuritySettings,
    ChatSettings,
)


class GeneralSettingsSerializer(serializers.ModelSerializer):

    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = GeneralSettings
        fields = [
            "id",
            "company_name",
            "application_name",
            "company_email",
            "company_phone",
            "company_website",
            "company_address",
            "company_logo",
            "timezone",
            "date_format",
            "language",
            "maintenance_mode",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return obj.updated_by.get_full_name() or obj.updated_by.username
        return None

    def validate_company_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Company name is required."
            )

        return value

    def validate_application_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Application name is required."
            )

        return value


class SecuritySettingsSerializer(serializers.ModelSerializer):

    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = SecuritySettings
        fields = [
            "id",
            "minimum_password_length",
            "require_uppercase",
            "require_lowercase",
            "require_numbers",
            "require_special_characters",
            "password_expiry_days",
            "max_login_attempts",
            "account_lockout_minutes",
            "session_timeout_minutes",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return obj.updated_by.get_full_name() or obj.updated_by.username
        return None

    def validate_minimum_password_length(self, value):
        if not 8 <= value <= 128:
            raise serializers.ValidationError(
                "Password length must be between 8 and 128."
            )
        return value

    def validate_password_expiry_days(self, value):
        if not 0 <= value <= 365:
            raise serializers.ValidationError(
                "Password expiry must be between 0 and 365 days."
            )
        return value

    def validate_max_login_attempts(self, value):
        if not 1 <= value <= 20:
            raise serializers.ValidationError(
                "Login attempts must be between 1 and 20."
            )
        return value

    def validate_account_lockout_minutes(self, value):
        if not 1 <= value <= 1440:
            raise serializers.ValidationError(
                "Lockout duration must be between 1 and 1440 minutes."
            )
        return value

    def validate_session_timeout_minutes(self, value):
        if not 5 <= value <= 1440:
            raise serializers.ValidationError(
                "Session timeout must be between 5 and 1440 minutes."
            )
        return value


class ChatSettingsSerializer(serializers.ModelSerializer):

    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ChatSettings
        fields = [
            "id",
            "chat_enabled",
            "individual_chat_enabled",
            "group_chat_enabled",
            "file_sharing_enabled",
            "image_sharing_enabled",
            "allow_group_creation",
            "allow_message_editing",
            "allow_message_deletion",
            "maximum_group_members",
            "maximum_file_size_mb",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "updated_by",
            "updated_by_name",
            "created_at",
            "updated_at",
        ]

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return obj.updated_by.get_full_name() or obj.updated_by.username
        return None

    def validate_maximum_group_members(self, value):
        if not 2 <= value <= 500:
            raise serializers.ValidationError(
                "Group members must be between 2 and 500."
            )
        return value

    def validate_maximum_file_size_mb(self, value):
        if not 1 <= value <= 100:
            raise serializers.ValidationError(
                "Maximum file size must be between 1 and 100 MB."
            )
        return value

    def validate(self, attrs):
        chat_enabled = attrs.get(
            "chat_enabled",
            getattr(self.instance, "chat_enabled", True)
        )

        individual_enabled = attrs.get(
            "individual_chat_enabled",
            getattr(self.instance, "individual_chat_enabled", True)
        )

        group_enabled = attrs.get(
            "group_chat_enabled",
            getattr(self.instance, "group_chat_enabled", True)
        )

        if not chat_enabled and (individual_enabled or group_enabled):
            attrs["individual_chat_enabled"] = False
            attrs["group_chat_enabled"] = False

        return attrs