from django.conf import settings
from django.db import models


class Employee(models.Model):

    class EmploymentType(models.TextChoices):
        FULL_TIME = "FULL_TIME", "Full Time"
        PART_TIME = "PART_TIME", "Part Time"
        CONTRACT = "CONTRACT", "Contract"
        INTERN = "INTERN", "Intern"

    class EmploymentStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        ON_LEAVE = "ON_LEAVE", "On Leave"
        TERMINATED = "TERMINATED", "Terminated"

    # Employee Account
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="employee_profile"
    )

    # Employee Information
    employee_code = models.CharField(
        max_length=30,
        unique=True
    )

    # Designation Relationship
    designation = models.ForeignKey(
        "designations.Designation",
        on_delete=models.PROTECT,
        related_name="employees",
        null=True,
        blank=True
    )

    employment_type = models.CharField(
        max_length=20,
        choices=EmploymentType.choices,
        default=EmploymentType.FULL_TIME
    )

    employment_status = models.CharField(
        max_length=20,
        choices=EmploymentStatus.choices,
        default=EmploymentStatus.ACTIVE
    )

    joining_date = models.DateField(
        null=True,
        blank=True
    )

    date_of_birth = models.DateField(
        null=True,
        blank=True
    )

    # Contact Information
    alternate_phone = models.CharField(
        max_length=15,
        blank=True
    )

    address = models.TextField(
        blank=True
    )

    city = models.CharField(
        max_length=100,
        blank=True
    )

    state = models.CharField(
        max_length=100,
        blank=True
    )

    postal_code = models.CharField(
        max_length=15,
        blank=True
    )

    # Reporting Manager
    reporting_manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="managed_employees"
    )

    # Additional Information
    notes = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Employee"
        verbose_name_plural = "Employees"

    def __str__(self):
        return (
            f"{self.employee_code} - "
            f"{self.user.get_full_name() or self.user.username}"
        )


class EmployeeActivity(models.Model):

    class Action(models.TextChoices):
        CREATED = "CREATED", "Employee Created"
        UPDATED = "UPDATED", "Employee Updated"
        ACTIVATED = "ACTIVATED", "Employee Activated"
        DEACTIVATED = "DEACTIVATED", "Employee Deactivated"
        MANAGER_ASSIGNED = (
            "MANAGER_ASSIGNED",
            "Reporting Manager Assigned"
        )
        MANAGER_CHANGED = (
            "MANAGER_CHANGED",
            "Reporting Manager Changed"
        )
        MANAGER_REMOVED = (
            "MANAGER_REMOVED",
            "Reporting Manager Removed"
        )
        PASSWORD_RESET = "PASSWORD_RESET", "Password Reset"

    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="performed_employee_activities"
    )

    action = models.CharField(
        max_length=40,
        choices=Action.choices
    )

    description = models.CharField(max_length=255)

    old_value = models.JSONField(null=True, blank=True)

    new_value = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

        indexes = [
            models.Index(fields=["employee", "-created_at"]),
            models.Index(fields=["action", "-created_at"]),
        ]

        verbose_name = "Employee Activity"
        verbose_name_plural = "Employee Activities"

    def __str__(self):
        return (
            f"{self.employee.employee_code} - "
            f"{self.get_action_display()}"
        )