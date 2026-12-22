from django.conf import settings
from django.db import models


class GeneralSettings(models.Model):

    company_name = models.CharField(
        max_length=200,
        default="ProjectHub"
    )

    application_name = models.CharField(
        max_length=150,
        default="ProjectHub"
    )

    company_email = models.EmailField(blank=True)

    company_phone = models.CharField(
        max_length=20,
        blank=True
    )

    company_website = models.URLField(
        max_length=255,
        blank=True
    )

    company_address = models.TextField(blank=True)

    company_logo = models.ImageField(
        upload_to="settings/branding/",
        null=True,
        blank=True
    )

    timezone = models.CharField(
        max_length=100,
        default="Asia/Kolkata"
    )

    date_format = models.CharField(
        max_length=30,
        default="DD/MM/YYYY"
    )

    language = models.CharField(
        max_length=20,
        default="en"
    )

    maintenance_mode = models.BooleanField(default=False)

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_general_settings"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "system_general_settings"
        verbose_name = "General Setting"
        verbose_name_plural = "General Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return self.application_name


class SecuritySettings(models.Model):

    minimum_password_length = models.PositiveSmallIntegerField(
        default=8
    )

    require_uppercase = models.BooleanField(default=True)

    require_lowercase = models.BooleanField(default=True)

    require_numbers = models.BooleanField(default=True)

    require_special_characters = models.BooleanField(default=False)

    password_expiry_days = models.PositiveSmallIntegerField(
        default=90
    )

    max_login_attempts = models.PositiveSmallIntegerField(
        default=5
    )

    account_lockout_minutes = models.PositiveSmallIntegerField(
        default=15
    )

    session_timeout_minutes = models.PositiveSmallIntegerField(
        default=60
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_security_settings"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "system_security_settings"
        verbose_name = "Security Setting"
        verbose_name_plural = "Security Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return "ProjectHub Security Settings"


class ChatSettings(models.Model):

    chat_enabled = models.BooleanField(default=True)

    individual_chat_enabled = models.BooleanField(default=True)

    group_chat_enabled = models.BooleanField(default=True)

    file_sharing_enabled = models.BooleanField(default=True)

    image_sharing_enabled = models.BooleanField(default=True)

    allow_group_creation = models.BooleanField(default=True)

    allow_message_editing = models.BooleanField(default=True)

    allow_message_deletion = models.BooleanField(default=True)

    maximum_group_members = models.PositiveSmallIntegerField(
        default=100
    )

    maximum_file_size_mb = models.PositiveSmallIntegerField(
        default=10
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_chat_settings"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "system_chat_settings"
        verbose_name = "Chat Setting"
        verbose_name_plural = "Chat Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return "ProjectHub Chat Settings"

class SettingsActivity(models.Model):

    SECTION_CHOICES = [
        ("GENERAL", "General Settings"),
        ("SECURITY", "Security Settings"),
        ("CHAT", "Chat Settings"),
    ]

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="system_settings_activities"
    )

    section = models.CharField(
        max_length=20,
        choices=SECTION_CHOICES,
        db_index=True
    )

    action = models.CharField(
        max_length=50,
        default="UPDATED"
    )

    description = models.TextField(blank=True)

    old_value = models.JSONField(
        default=dict,
        blank=True
    )

    new_value = models.JSONField(
        default=dict,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True
    )

    class Meta:
        db_table = "system_settings_activities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.section} - {self.action}"    