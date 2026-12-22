from django.conf import settings
from django.db import models
from django.core.exceptions import ValidationError


class Team(models.Model):

    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
    ]

    team_code = models.CharField(
        max_length=30,
        unique=True
    )

    team_name = models.CharField(
        max_length=150
    )

    description = models.TextField(
        blank=True
    )

    department = models.ForeignKey(
        "departments.Department",
        on_delete=models.PROTECT,
        related_name="teams"
    )

    team_leader = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="led_teams"
    )

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default="ACTIVE",
        db_index=True
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_teams"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "teams"
        ordering = ["team_name"]

        indexes = [
            models.Index(
                fields=["team_code"],
                name="team_code_idx"
            ),
            models.Index(
                fields=["status"],
                name="team_status_idx"
            ),
            models.Index(
                fields=["department"],
                name="team_department_idx"
            ),
        ]

        verbose_name = "Team"
        verbose_name_plural = "Teams"

    def __str__(self):
        return f"{self.team_name} ({self.team_code})"


class TeamMember(models.Model):

    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
    ]

    team = models.ForeignKey(
        Team,
        on_delete=models.CASCADE,
        related_name="members"
    )

    employee = models.ForeignKey(
        "employees.Employee",
        on_delete=models.PROTECT,
        related_name="team_memberships"
    )

    assigned_date = models.DateField(
        auto_now_add=True
    )

    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_team_members"
    )

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default="ACTIVE",
        db_index=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "team_members"
        ordering = ["-assigned_date"]

        constraints = [
            models.UniqueConstraint(
                fields=["team", "employee"],
                name="unique_employee_per_team"
            )
        ]

        indexes = [
            models.Index(
                fields=["team", "status"],
                name="team_member_status_idx"
            ),
        ]

        verbose_name = "Team Member"
        verbose_name_plural = "Team Members"

    def __str__(self):
        return f"{self.employee} - {self.team.team_name}"


class TeamActivity(models.Model):

    ACTION_CHOICES = [
        ("CREATED", "Created"),
        ("UPDATED", "Updated"),
        ("ACTIVATED", "Activated"),
        ("DEACTIVATED", "Deactivated"),
        ("LEADER_ASSIGNED", "Team Leader Assigned"),
        ("LEADER_CHANGED", "Team Leader Changed"),
        ("LEADER_REMOVED", "Team Leader Removed"),
        ("MEMBER_ADDED", "Member Added"),
        ("MEMBER_REMOVED", "Member Removed"),
        ("MEMBER_STATUS_CHANGED", "Member Status Changed"),
    ]

    team = models.ForeignKey(
        Team,
        on_delete=models.CASCADE,
        related_name="activities"
    )

    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="team_activities"
    )

    action = models.CharField(
        max_length=30,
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

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        db_table = "team_activities"
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["team", "-created_at"],
                name="team_activity_idx"
            ),
        ]

        verbose_name = "Team Activity"
        verbose_name_plural = "Team Activities"

    def __str__(self):
        return f"{self.team.team_name} - {self.action}"