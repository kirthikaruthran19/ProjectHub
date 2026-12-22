from rest_framework import serializers

from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):

    department_head_name = serializers.SerializerMethodField()
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model = Department

        fields = [
            "id",
            "name",
            "code",
            "description",
            "department_head",
            "department_head_name",
            "employee_count",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "employee_count",
        ]

    # --------------------------------------------------
    # DEPARTMENT HEAD NAME
    # --------------------------------------------------

    def get_department_head_name(self, obj):

        if obj.department_head:
            return (
                obj.department_head.get_full_name()
                or obj.department_head.username
            )

        return None

    # --------------------------------------------------
    # EMPLOYEE COUNT
    # --------------------------------------------------

    def get_employee_count(self, obj):

        if hasattr(obj, "employee_count"):
            return obj.employee_count

        return 0

    # --------------------------------------------------
    # VALIDATE DEPARTMENT NAME
    # --------------------------------------------------

    def validate_name(self, value):

        value = value.strip()

        queryset = Department.objects.filter(
            name__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "A department with this name already exists."
            )

        return value

    # --------------------------------------------------
    # VALIDATE DEPARTMENT CODE
    # --------------------------------------------------

    def validate_code(self, value):

        value = value.strip().upper()

        queryset = Department.objects.filter(
            code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "A department with this code already exists."
            )

        return value

    # --------------------------------------------------
    # VALIDATE DEPARTMENT HEAD
    # --------------------------------------------------

    def validate_department_head(self, value):

        if value and not value.is_active:
            raise serializers.ValidationError(
                "An inactive user cannot be assigned as department head."
            )

        allowed_roles = [
            "ADMIN",
            "TEAM_LEAD",
            "PROJECT_MANAGER",
            "PROJECT_LEAD",
        ]

        if value and getattr(value, "role", None) not in allowed_roles:
            raise serializers.ValidationError(
                "Select an Admin, Team Lead, Project Manager or Project Lead."
            )

        return value