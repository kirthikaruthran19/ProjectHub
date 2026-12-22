from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User, EmailOTP, PasswordResetOTP


# ==========================================================
# CUSTOM USER ADMIN
# ==========================================================

@admin.register(User)
class CustomUserAdmin(UserAdmin):

    list_display = (
        "username",
        "email",
        "role",
        "is_active",
        "email_verified",
        "is_superuser",
    )

    list_filter = (
        "role",
        "is_active",
        "email_verified",
    )

    search_fields = (
        "username",
        "email",
        "phone_number",
    )

    fieldsets = UserAdmin.fieldsets + (
        (
            "ProjectHub Information",
            {
                "fields": (
                    "role",
                    "phone_number",
                    "profile_image",
                    "is_first_login",
                    "email_verified",
                )
            },
        ),
    )


# ==========================================================
# LOGIN EMAIL OTP ADMIN
# ==========================================================

@admin.register(EmailOTP)
class EmailOTPAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "created_at",
        "expires_at",
        "attempts",
        "is_used",
    )

    list_filter = (
        "is_used",
    )

    search_fields = (
        "user__username",
        "user__email",
    )

    readonly_fields = (
        "otp_hash",
        "created_at",
        "verified_at",
    )


# ==========================================================
# PASSWORD RESET OTP ADMIN
# ==========================================================

@admin.register(PasswordResetOTP)
class PasswordResetOTPAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "created_at",
        "expires_at",
        "attempts",
        "otp_verified_at",
        "is_used",
    )

    list_filter = (
        "is_used",
        "otp_verified_at",
    )

    search_fields = (
        "user__username",
        "user__email",
    )

    readonly_fields = (
        "otp_hash",
        "reset_token_hash",
        "created_at",
        "otp_verified_at",
        "reset_token_expires_at",
    )