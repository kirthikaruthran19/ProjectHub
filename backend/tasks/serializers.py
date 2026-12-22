import os

from rest_framework import serializers

from .models import (
    Task,
    TaskActivity,
    TaskComment,
    TaskAttachment,
)


# ==========================================================
# TASK SERIALIZER
# ==========================================================

class TaskSerializer(serializers.ModelSerializer):

    project_name = serializers.CharField(
        source="project.project_name",
        read_only=True
    )

    team_name = serializers.CharField(
        source="team.team_name",
        read_only=True,
        allow_null=True
    )

    employee_name = serializers.SerializerMethodField()

    employee_code = serializers.CharField(
        source="assigned_to.employee_code",
        read_only=True
    )

    assigned_by_name = serializers.SerializerMethodField()

    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Task

        fields = [
            "id",
            "task_code",
            "title",
            "description",

            "project",
            "project_name",

            "team",
            "team_name",

            "assigned_to",
            "employee_name",
            "employee_code",

            "assigned_by",
            "assigned_by_name",

            "start_date",
            "due_date",

            "priority",
            "status",
            "progress",

            "estimated_hours",
            "actual_hours",

            "created_by",
            "created_by_name",

            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "assigned_by",
            "created_by",
            "created_at",
            "updated_at",
        ]

    # --------------------------------------------------
    # EMPLOYEE NAME
    # --------------------------------------------------

    def get_employee_name(self, obj):

        if obj.assigned_to and obj.assigned_to.user:

            user = obj.assigned_to.user

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return None

    # --------------------------------------------------
    # ASSIGNED BY NAME
    # --------------------------------------------------

    def get_assigned_by_name(self, obj):

        if obj.assigned_by:

            user = obj.assigned_by

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return None

    # --------------------------------------------------
    # CREATED BY NAME
    # --------------------------------------------------

    def get_created_by_name(self, obj):

        if obj.created_by:

            user = obj.created_by

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return None

    # --------------------------------------------------
    # TASK CODE VALIDATION
    # --------------------------------------------------

    def validate_task_code(self, value):

        value = value.strip().upper()

        queryset = Task.objects.filter(
            task_code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This task code already exists."
            )

        return value

    # --------------------------------------------------
    # TITLE VALIDATION
    # --------------------------------------------------

    def validate_title(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Task title must contain at least 3 characters."
            )

        return value

    # --------------------------------------------------
    # PROJECT VALIDATION
    # --------------------------------------------------

    def validate_project(self, value):

        if value.status in ["COMPLETED", "CANCELLED"]:
            raise serializers.ValidationError(
                "Tasks cannot be assigned to completed or cancelled projects."
            )

        return value

    # --------------------------------------------------
    # TEAM VALIDATION
    # --------------------------------------------------

    def validate_team(self, value):

        if value is None:
            return value

        if value.status != "ACTIVE":
            raise serializers.ValidationError(
                "Select an active team."
            )

        return value

    # --------------------------------------------------
    # EMPLOYEE VALIDATION
    # --------------------------------------------------

    def validate_assigned_to(self, value):

        if value.status != "ACTIVE":
            raise serializers.ValidationError(
                "Tasks can only be assigned to active employees."
            )

        if not value.user or not value.user.is_active:
            raise serializers.ValidationError(
                "The selected employee account is inactive."
            )

        return value

    # --------------------------------------------------
    # DATE AND OTHER FIELD VALIDATION
    # --------------------------------------------------

    def validate(self, attrs):

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None)
        )

        due_date = attrs.get(
            "due_date",
            getattr(self.instance, "due_date", None)
        )

        if start_date and due_date and due_date < start_date:
            raise serializers.ValidationError({
                "due_date": "Due date cannot be earlier than start date."
            })

        estimated_hours = attrs.get(
            "estimated_hours",
            getattr(self.instance, "estimated_hours", 0)
        )

        actual_hours = attrs.get(
            "actual_hours",
            getattr(self.instance, "actual_hours", 0)
        )

        progress = attrs.get(
            "progress",
            getattr(self.instance, "progress", 0)
        )

        if estimated_hours is not None and estimated_hours < 0:
            raise serializers.ValidationError({
                "estimated_hours": "Estimated hours cannot be negative."
            })

        if actual_hours is not None and actual_hours < 0:
            raise serializers.ValidationError({
                "actual_hours": "Actual hours cannot be negative."
            })

        if progress < 0 or progress > 100:
            raise serializers.ValidationError({
                "progress": "Progress must be between 0 and 100."
            })

        return attrs


# ==========================================================
# TASK ACTIVITY SERIALIZER
# ==========================================================

class TaskActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TaskActivity

        fields = [
            "id",
            "task",
            "performed_by",
            "performed_by_name",
            "action",
            "description",
            "old_value",
            "new_value",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "task",
            "performed_by",
            "created_at",
        ]

    def get_performed_by_name(self, obj):

        if obj.performed_by:

            user = obj.performed_by

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return None


# ==========================================================
# TASK COMMENT SERIALIZER
# ==========================================================

class TaskCommentSerializer(serializers.ModelSerializer):

    user_name = serializers.SerializerMethodField()

    class Meta:
        model = TaskComment

        fields = [
            "id",
            "task",
            "user",
            "user_name",
            "comment",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "task",
            "user",
            "user_name",
            "created_at",
            "updated_at",
        ]

    # --------------------------------------------------
    # USER NAME
    # --------------------------------------------------

    def get_user_name(self, obj):

        if obj.user:

            user = obj.user

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return "Unknown User"

    # --------------------------------------------------
    # COMMENT VALIDATION
    # --------------------------------------------------

    def validate_comment(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Comment cannot be empty."
            )

        if len(value) > 5000:
            raise serializers.ValidationError(
                "Comment cannot exceed 5000 characters."
            )

        return value


# ==========================================================
# TASK ATTACHMENT SERIALIZER
# ==========================================================

class TaskAttachmentSerializer(serializers.ModelSerializer):

    uploaded_by_name = serializers.SerializerMethodField()

    file_url = serializers.SerializerMethodField()

    ALLOWED_EXTENSIONS = {
        ".pdf",
        ".doc",
        ".docx",
        ".xls",
        ".xlsx",
        ".csv",
        ".txt",
        ".png",
        ".jpg",
        ".jpeg",
        ".zip",
    }

    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

    class Meta:
        model = TaskAttachment

        fields = [
            "id",
            "task",
            "uploaded_by",
            "uploaded_by_name",
            "file",
            "file_url",
            "original_filename",
            "file_size",
            "content_type",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "task",
            "uploaded_by",
            "uploaded_by_name",
            "file_url",
            "original_filename",
            "file_size",
            "content_type",
            "created_at",
        ]

    # --------------------------------------------------
    # UPLOADED BY NAME
    # --------------------------------------------------

    def get_uploaded_by_name(self, obj):

        if obj.uploaded_by:

            user = obj.uploaded_by

            full_name = (
                f"{user.first_name} {user.last_name}"
            ).strip()

            return full_name or user.username

        return "Unknown User"

    # --------------------------------------------------
    # FILE URL
    # --------------------------------------------------

    def get_file_url(self, obj):

        request = self.context.get("request")

        if not obj.file:
            return None

        try:
            file_url = obj.file.url

            if request:
                return request.build_absolute_uri(file_url)

            return file_url

        except (ValueError, AttributeError):
            return None

    # --------------------------------------------------
    # FILE VALIDATION
    # --------------------------------------------------

    def validate_file(self, value):

        extension = os.path.splitext(value.name)[1].lower()

        if extension not in self.ALLOWED_EXTENSIONS:
            raise serializers.ValidationError(
                "Unsupported file format."
            )

        if value.size == 0:
            raise serializers.ValidationError(
                "Empty files cannot be uploaded."
            )

        if value.size > self.MAX_FILE_SIZE:
            raise serializers.ValidationError(
                "File size cannot exceed 10 MB."
            )

        return value

    # --------------------------------------------------
    # CREATE ATTACHMENT
    # --------------------------------------------------

    def create(self, validated_data):

        uploaded_file = validated_data["file"]

        validated_data["original_filename"] = os.path.basename(
            uploaded_file.name
        )

        validated_data["file_size"] = uploaded_file.size

        validated_data["content_type"] = (
            getattr(uploaded_file, "content_type", "") or ""
        )

        return super().create(validated_data)