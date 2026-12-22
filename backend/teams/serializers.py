from rest_framework import serializers

from departments.models import Department
from employees.models import Employee
from accounts.models import User

from .models import Team, TeamMember, TeamActivity


class TeamSerializer(serializers.ModelSerializer):

    department_name = serializers.CharField(
        source="department.name",
        read_only=True
    )

    team_leader_name = serializers.SerializerMethodField()

    team_leader_email = serializers.EmailField(
        source="team_leader.email",
        read_only=True
    )

    member_count = serializers.SerializerMethodField()

    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Team

        fields = [
            "id",
            "team_code",
            "team_name",
            "description",
            "department",
            "department_name",
            "team_leader",
            "team_leader_name",
            "team_leader_email",
            "member_count",
            "status",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_team_leader_name(self, obj):
        if obj.team_leader:
            return (
                obj.team_leader.get_full_name()
                or obj.team_leader.username
            )
        return None

    def get_member_count(self, obj):
        return obj.members.filter(status="ACTIVE").count()

    def get_created_by_name(self, obj):
        if obj.created_by:
            return (
                obj.created_by.get_full_name()
                or obj.created_by.username
            )
        return None

    def validate_team_code(self, value):

        value = value.strip().upper()

        queryset = Team.objects.filter(
            team_code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This team code already exists."
            )

        if not value:
            raise serializers.ValidationError(
                "Team code is required."
            )

        return value

    def validate_team_name(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Team name must contain at least 3 characters."
            )

        return value

    def validate_department(self, value):

        if value.status != "ACTIVE":
            raise serializers.ValidationError(
                "Cannot assign an inactive department."
            )

        return value

    def validate_team_leader(self, value):

        if value is None:
            return value

        if not value.is_active:
            raise serializers.ValidationError(
                "Selected Team Leader is inactive."
            )

        if getattr(value, "role", None) != "TEAM_LEAD":
            raise serializers.ValidationError(
                "Selected user must have the TEAM_LEAD role."
            )

        return value


class TeamMemberSerializer(serializers.ModelSerializer):

    employee_code = serializers.CharField(
        source="employee.employee_code",
        read_only=True
    )

    employee_name = serializers.SerializerMethodField()

    employee_email = serializers.EmailField(
        source="employee.user.email",
        read_only=True
    )

    department_name = serializers.CharField(
        source="employee.designation.department.name",
        read_only=True
    )

    assigned_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamMember

        fields = [
            "id",
            "team",
            "employee",
            "employee_code",
            "employee_name",
            "employee_email",
            "department_name",
            "assigned_date",
            "assigned_by",
            "assigned_by_name",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "assigned_date",
            "assigned_by",
            "created_at",
            "updated_at",
        ]

    def get_employee_name(self, obj):
        user = obj.employee.user

        return (
            user.get_full_name()
            or user.username
        )

    def get_assigned_by_name(self, obj):
        if obj.assigned_by:
            return (
                obj.assigned_by.get_full_name()
                or obj.assigned_by.username
            )

        return None

    def validate_employee(self, value):

        if value.status != "ACTIVE":
            raise serializers.ValidationError(
                "Cannot assign an inactive employee."
            )

        if not value.user.is_active:
            raise serializers.ValidationError(
                "The employee's user account is inactive."
            )

        return value

    def validate(self, attrs):

        team = attrs.get(
            "team",
            getattr(self.instance, "team", None)
        )

        employee = attrs.get(
            "employee",
            getattr(self.instance, "employee", None)
        )

        if team and employee:

            existing = TeamMember.objects.filter(
                team=team,
                employee=employee
            )

            if self.instance:
                existing = existing.exclude(
                    pk=self.instance.pk
                )

            if existing.exists():
                raise serializers.ValidationError({
                    "employee": (
                        "This employee is already assigned "
                        "to this team."
                    )
                })

        return attrs


class TeamActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamActivity

        fields = [
            "id",
            "team",
            "performed_by",
            "performed_by_name",
            "action",
            "description",
            "old_value",
            "new_value",
            "created_at",
        ]

        read_only_fields = fields

    def get_performed_by_name(self, obj):

        if obj.performed_by:
            return (
                obj.performed_by.get_full_name()
                or obj.performed_by.username
            )

        return None