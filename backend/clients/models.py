from django.conf import settings
from django.db import models


class Client(models.Model):

    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
    ]

    # Basic Information
    client_code = models.CharField(max_length=30, unique=True)
    company_name = models.CharField(max_length=200)
    industry = models.CharField(max_length=150, blank=True)
    website = models.URLField(max_length=255, blank=True)

    # Contact Information
    contact_person = models.CharField(max_length=150)
    email = models.EmailField(blank=True)
    phone_number = models.CharField(max_length=20)
    alternate_phone = models.CharField(max_length=20, blank=True)

    # Address Information
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default="India")
    postal_code = models.CharField(max_length=20, blank=True)

    # Status and Notes
    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default="ACTIVE",
        db_index=True
    )

    notes = models.TextField(blank=True)

    # Audit Information
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_clients"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "clients"
        ordering = ["company_name"]
        verbose_name = "Client"
        verbose_name_plural = "Clients"

        indexes = [
            models.Index(
                fields=["company_name"],
                name="client_company_idx"
            ),
            models.Index(
                fields=["status"],
                name="client_status_idx"
            ),
        ]

    def __str__(self):
        return f"{self.company_name} ({self.client_code})"


class ClientActivity(models.Model):

    ACTION_CHOICES = [
        ("CREATED", "Created"),
        ("UPDATED", "Updated"),
        ("ACTIVATED", "Activated"),
        ("DEACTIVATED", "Deactivated"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="client_activities"
    )

    action = models.CharField(
        max_length=20,
        choices=ACTION_CHOICES
    )

    description = models.TextField()

    old_value = models.JSONField(
        null=True,
        blank=True
    )

    new_value = models.JSONField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "client_activities"
        ordering = ["-created_at"]
        verbose_name = "Client Activity"
        verbose_name_plural = "Client Activities"

    def __str__(self):
        return f"{self.client.company_name} - {self.action}"