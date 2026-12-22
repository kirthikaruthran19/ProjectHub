from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class AdminLoginSerializer(serializers.Serializer):
    """
    Accepts either:
    {
        "identifier": "adminhub",
        "password": "password"
    }

    Or:
    {
        "username": "adminhub",
        "password": "password"
    }
    """

    identifier = serializers.CharField(
        required=False,
        allow_blank=False,
        trim_whitespace=True
    )

    username = serializers.CharField(
        required=False,
        allow_blank=False,
        trim_whitespace=True
    )

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):
        identifier = attrs.get("identifier") or attrs.get("username")

        if not identifier:
            raise serializers.ValidationError({
                "identifier": "Enter your username or work email."
            })

        attrs["identifier"] = identifier.strip()
        return attrs


class OTPVerificationSerializer(serializers.Serializer):

    username = serializers.CharField(
        required=True,
        trim_whitespace=True
    )

    otp = serializers.RegexField(
        regex=r"^\d{6}$",
        error_messages={
            "invalid": "Enter a valid 6-digit OTP."
        }
    )


class ResendOTPSerializer(serializers.Serializer):

    username = serializers.CharField(
        required=True,
        trim_whitespace=True
    )


class AdminProfileSerializer(serializers.ModelSerializer):
    profile_image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "profile_image",
            "role",
            "email_verified",
            "is_first_login",
            "date_joined",
        ]
        read_only_fields = [
            "id",
            "username",
            "role",
            "email_verified",
            "is_first_login",
            "date_joined",
        ]

    def validate_email(self, value):
        existing = User.objects.filter(email__iexact=value)
        if self.instance:
            existing = existing.exclude(pk=self.instance.pk)
        if existing.exists():
            raise serializers.ValidationError(
                "This email address is already registered."
            )
        return value
