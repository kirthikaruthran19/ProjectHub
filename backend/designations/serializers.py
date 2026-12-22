from rest_framework import serializers

from .models import Designation


class DesignationSerializer(serializers.ModelSerializer):

    department_name = serializers.CharField(
        source="department.name",
        read_only=True
    )

    employee_count = serializers.IntegerField(
        read_only=True
    )

    class Meta:

        model = Designation

        fields = [
            "id",
            "name",
            "code",
            "department",
            "department_name",
            "description",
            "status",
            "employee_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "department_name",
            "employee_count",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Designation name is required."
            )

        return value

    def validate_code(self, value):

        value = value.strip().upper()

        if not value:
            raise serializers.ValidationError(
                "Designation code is required."
            )

        queryset = Designation.objects.filter(
            code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This designation code already exists."
            )

        return value

    def validate(self, attrs):

        attrs = super().validate(attrs)

        name = attrs.get(
            "name",
            self.instance.name if self.instance else ""
        )

        department = attrs.get(
            "department",
            self.instance.department if self.instance else None
        )

        queryset = Designation.objects.filter(
            name__iexact=name
        )

        if department is None:
            queryset = queryset.filter(
                department__isnull=True
            )
        else:
            queryset = queryset.filter(
                department=department
            )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError({
                "name": (
                    "This designation already exists "
                    "in the selected department."
                )
            })

        return attrs