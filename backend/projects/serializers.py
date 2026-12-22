from rest_framework import serializers

from .models import Project, ProjectActivity


class ProjectSerializer(serializers.ModelSerializer):

    # ==========================================
    # RELATED DISPLAY FIELDS
    # ==========================================

    client_name = serializers.CharField(
        source="client.company_name",
        read_only=True
    )

    project_manager_name = serializers.SerializerMethodField()

    project_lead_name = serializers.SerializerMethodField()

    created_by_name = serializers.SerializerMethodField()

    # ==========================================
    # META
    # ==========================================

    class Meta:
        model = Project

        fields = [
            "id",

            # Basic Information
            "project_code",
            "project_name",
            "description",

            # Client
            "client",
            "client_name",

            # Project Manager
            "project_manager",
            "project_manager_name",

            # Project Lead
            "project_lead",
            "project_lead_name",

            # Timeline
            "start_date",
            "end_date",

            # Financial Information
            "budget",

            # Project Status
            "priority",
            "status",
            "progress",

            # Audit Information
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

    # ==========================================
    # DISPLAY METHODS
    # ==========================================

    def get_project_manager_name(self, obj):

        if obj.project_manager:
            return (
                obj.project_manager.get_full_name()
                or obj.project_manager.username
            )

        return None

    def get_project_lead_name(self, obj):

        if obj.project_lead:
            return (
                obj.project_lead.get_full_name()
                or obj.project_lead.username
            )

        return None

    def get_created_by_name(self, obj):

        if obj.created_by:
            return (
                obj.created_by.get_full_name()
                or obj.created_by.username
            )

        return None

    # ==========================================
    # PROJECT CODE VALIDATION
    # ==========================================

    def validate_project_code(self, value):

        value = value.strip().upper()

        queryset = Project.objects.filter(
            project_code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This project code already exists."
            )

        return value

    # ==========================================
    # PROJECT NAME VALIDATION
    # ==========================================

    def validate_project_name(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Project name must contain at least 3 characters."
            )

        return value

    # ==========================================
    # CLIENT VALIDATION
    # ==========================================

    def validate_client(self, value):

        if value.status != "ACTIVE":
            raise serializers.ValidationError(
                "Cannot assign an inactive client."
            )

        return value

    # ==========================================
    # PROJECT MANAGER VALIDATION
    # ==========================================

    def validate_project_manager(self, value):

        if value is None:
            return value

        if not value.is_active:
            raise serializers.ValidationError(
                "Selected Project Manager is inactive."
            )

        if value.role != "PROJECT_MANAGER":
            raise serializers.ValidationError(
                "Selected user must have the Project Manager role."
            )

        return value

    # ==========================================
    # PROJECT LEAD VALIDATION
    # ==========================================

    def validate_project_lead(self, value):

        if value is None:
            return value

        if not value.is_active:
            raise serializers.ValidationError(
                "Selected Project Lead is inactive."
            )

        if value.role != "PROJECT_LEAD":
            raise serializers.ValidationError(
                "Selected user must have the Project Lead role."
            )

        return value

    # ==========================================
    # BUDGET VALIDATION
    # ==========================================

    def validate_budget(self, value):

        if value < 0:
            raise serializers.ValidationError(
                "Project budget cannot be negative."
            )

        return value

    # ==========================================
    # PROGRESS VALIDATION
    # ==========================================

    def validate_progress(self, value):

        if not 0 <= value <= 100:
            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )

        return value

    # ==========================================
    # GENERAL PROJECT VALIDATION
    # ==========================================

    def validate(self, attrs):

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None)
        )

        end_date = attrs.get(
            "end_date",
            getattr(self.instance, "end_date", None)
        )

        if start_date and end_date and start_date > end_date:
            raise serializers.ValidationError({
                "end_date": "End date cannot be before start date."
            })

        return attrs


# =====================================================
# PROJECT ACTIVITY SERIALIZER
# =====================================================

class ProjectActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ProjectActivity

        fields = [
            "id",
            "project",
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