from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers


# ==========================================================
# FORGOT PASSWORD SERIALIZER
# ==========================================================

class ForgotPasswordSerializer(serializers.Serializer):

    identifier = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    def validate_identifier(self, value):
        return value.strip()


# ==========================================================
# VERIFY PASSWORD RESET OTP SERIALIZER
# ==========================================================

class VerifyResetOTPSerializer(serializers.Serializer):

    identifier = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    otp = serializers.CharField(
        required=True,
        min_length=6,
        max_length=6,
        trim_whitespace=True
    )

    def validate_identifier(self, value):
        return value.strip()

    def validate_otp(self, value):
        if not value.isdigit():
            raise serializers.ValidationError(
                "OTP must contain exactly 6 digits."
            )

        return value


# ==========================================================
# RESET PASSWORD SERIALIZER
# ==========================================================

class ResetPasswordSerializer(serializers.Serializer):

    identifier = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    reset_token = serializers.CharField(
        required=True,
        write_only=True
    )

    new_password = serializers.CharField(
        required=True,
        write_only=True,
        trim_whitespace=False
    )

    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        trim_whitespace=False
    )

    def validate_identifier(self, value):
        return value.strip()

    def validate(self, attrs):

        new_password = attrs.get("new_password")
        confirm_password = attrs.get("confirm_password")

        if new_password != confirm_password:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        # Apply Django password validation rules
        validate_password(new_password)

        return attrs