from django.contrib import admin
from .models import Client, ClientActivity


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):

    list_display = (
        "client_code",
        "company_name",
        "contact_person",
        "email",
        "phone_number",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "industry",
        "created_at",
    )

    search_fields = (
        "client_code",
        "company_name",
        "contact_person",
        "email",
        "phone_number",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )


@admin.register(ClientActivity)
class ClientActivityAdmin(admin.ModelAdmin):

    list_display = (
        "client",
        "action",
        "performed_by",
        "created_at",
    )

    list_filter = (
        "action",
        "created_at",
    )

    search_fields = (
        "client__company_name",
        "description",
    )

    readonly_fields = (
        "client",
        "performed_by",
        "action",
        "description",
        "old_value",
        "new_value",
        "created_at",
    )