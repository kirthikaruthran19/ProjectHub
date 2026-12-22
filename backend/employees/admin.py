from django.contrib import admin
from .models import Employee, EmployeeActivity


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):

    list_display = (
        "employee_code",
        "get_employee_name",
        "get_email",
        "designation",
        "employment_type",
        "employment_status",
        "joining_date",
    )

    list_filter = (
        "employment_type",
        "employment_status",
        "joining_date",
    )

    search_fields = (
        "employee_code",
        "user__username",
        "user__first_name",
        "user__last_name",
        "user__email",
        "designation",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    list_per_page = 25

    @admin.display(description="Employee Name")
    def get_employee_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    @admin.display(description="Email")
    def get_email(self, obj):
        return obj.user.email

@admin.register(EmployeeActivity)
class EmployeeActivityAdmin(admin.ModelAdmin):
    list_display = (
        "employee",
        "action",
        "performed_by",
        "created_at",
    )
    list_filter = ("action", "created_at")
    search_fields = (
        "employee__employee_code",
        "employee__user__username",
        "employee__user__first_name",
        "employee__user__last_name",
        "description",
        "performed_by__username",
    )
    readonly_fields = (
        "employee",
        "performed_by",
        "action",
        "description",
        "old_value",
        "new_value",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
