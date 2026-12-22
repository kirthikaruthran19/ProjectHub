from django.contrib import admin

from .models import Designation


@admin.register(Designation)
class DesignationAdmin(admin.ModelAdmin):

    list_display = [
        "id",
        "name",
        "code",
        "department",
        "status",
        "created_at",
    ]

    list_filter = [
        "status",
        "department",
    ]

    search_fields = [
        "name",
        "code",
        "department__name",
    ]

    readonly_fields = [
        "created_at",
        "updated_at",
    ]

    ordering = [
        "name",
    ]