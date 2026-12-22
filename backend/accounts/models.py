from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


# ==========================================================
# CUSTOM USER MODEL
# ==========================================================

class User(AbstractUser):

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        TEAM_LEAD = "TEAM_LEAD", "Team Lead"
        PROJECT_MANAGER = "PROJECT_MANAGER", "Project Manager"
        PROJECT_LEAD = "PROJECT_LEAD", "Project Lead"
        EMPLOYEE = "EMPLOYEE", "Employee"

    # System Role
    role = models.CharField(
        max_length=30,
        choices=Role.choices,
        default=Role.EMPLOYEE
    )

    # Personal Information
    email = models.EmailField(
    unique=False,
    blank=False,
    null=False
)

    phone_number = models.CharField(
        max_length=15,
        blank=True,
        null=True
    )

    profile_image = models.ImageField(
        upload_to="profiles/",
        blank=True,
        null=True
    )

    # Account Security
    is_first_login = models.BooleanField(
        default=True
    )

    email_verified = models.BooleanField(
        default=False
    )

    # Account Information
    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.username} - {self.role}"

    @property
    def is_admin_user(self):
        return self.role == self.Role.ADMIN


# ==========================================================
# EMAIL OTP MODEL - LOGIN VERIFICATION
# ==========================================================

class EmailOTP(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="email_otps"
    )

    # Store hashed OTP, never plaintext OTP
    otp_hash = models.CharField(
        max_length=255
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    expires_at = models.DateTimeField()

    attempts = models.PositiveIntegerField(
        default=0
    )

    is_used = models.BooleanField(
        default=False
    )

    verified_at = models.DateTimeField(
        blank=True,
        null=True
    )

    def __str__(self):
        return f"OTP - {self.user.username}"

    @property
    def is_expired(self):
        return timezone.now() >= self.expires_at

    @property
    def is_valid(self):
        return (
            not self.is_used
            and not self.is_expired
            and self.attempts < 5
        )


# ==========================================================
# PASSWORD RESET OTP MODEL
# ==========================================================

class PasswordResetOTP(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="password_reset_otps"
    )

    # Hashed password-reset OTP
    otp_hash = models.CharField(
        max_length=255
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    expires_at = models.DateTimeField()

    attempts = models.PositiveIntegerField(
        default=0
    )

    # OTP verification
    otp_verified_at = models.DateTimeField(
        null=True,
        blank=True
    )

    # Hashed one-time reset token
    reset_token_hash = models.CharField(
        max_length=255,
        blank=True
    )

    reset_token_expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    is_used = models.BooleanField(
        default=False
    )

    def __str__(self):
        return f"Password Reset - {self.user.username}"

    @property
    def is_expired(self):
        return timezone.now() >= self.expires_at