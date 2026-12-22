from pathlib import Path

from rest_framework import serializers

from .models import (
    Submission,
    SubmissionAttachment,
    SubmissionActivity,
)


# ======================================================
# SUBMISSION ATTACHMENT SERIALIZER
# ======================================================

class SubmissionAttachmentSerializer(serializers.ModelSerializer):

    uploaded_by_name = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = SubmissionAttachment

        fields = [
            "id",
            "submission",
            "file",
            "file_url",
            "original_filename",
            "file_size",
            "content_type",
            "uploaded_by",
            "uploaded_by_name",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "original_filename",
            "file_size",
            "content_type",
            "uploaded_by",
            "uploaded_by_name",
            "created_at",
        ]

    def get_uploaded_by_name(self, obj):

        if not obj.uploaded_by:
            return None

        return (
            obj.uploaded_by.get_full_name()
            or obj.uploaded_by.username
        )

    def get_file_url(self, obj):

        request = self.context.get("request")

        if not obj.file:
            return None

        try:
            url = obj.file.url

            if request:
                return request.build_absolute_uri(url)

            return url

        except (ValueError, AttributeError):
            return None

    def validate_file(self, value):

        allowed_extensions = [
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
        ]

        max_size = 10 * 1024 * 1024

        extension = Path(value.name).suffix.lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Unsupported file format."
            )

        if value.size > max_size:
            raise serializers.ValidationError(
                "File size must not exceed 10 MB."
            )

        if value.size <= 0:
            raise serializers.ValidationError(
                "Empty files cannot be uploaded."
            )

        return value

    def create(self, validated_data):

        uploaded_file = validated_data.get("file")

        request = self.context.get("request")

        if uploaded_file:
            validated_data["original_filename"] = uploaded_file.name
            validated_data["file_size"] = uploaded_file.size
            validated_data["content_type"] = (
                getattr(uploaded_file, "content_type", "") or ""
            )

        if request and request.user.is_authenticated:
            validated_data["uploaded_by"] = request.user

        return super().create(validated_data)


# ======================================================
# SUBMISSION SERIALIZER
# ======================================================

class SubmissionSerializer(serializers.ModelSerializer):

    task_code = serializers.CharField(
        source="task.task_code",
        read_only=True
    )

    task_title = serializers.CharField(
        source="task.title",
        read_only=True
    )

    project_name = serializers.CharField(
        source="task.project.project_name",
        read_only=True
    )

    submitted_by_name = serializers.SerializerMethodField()

    reviewed_by_name = serializers.SerializerMethodField()

    attachment_count = serializers.SerializerMethodField()

    attachments = SubmissionAttachmentSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Submission

        fields = [
            "id",
            "task",
            "task_code",
            "task_title",
            "project_name",
            "submitted_by",
            "submitted_by_name",
            "submission_title",
            "description",
            "status",
            "reviewed_by",
            "reviewed_by_name",
            "review_comments",
            "submitted_at",
            "reviewed_at",
            "revision_number",
            "attachment_count",
            "attachments",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "submitted_by",
            "status",
            "reviewed_by",
            "review_comments",
            "submitted_at",
            "reviewed_at",
            "revision_number",
            "attachment_count",
            "attachments",
            "created_at",
            "updated_at",
        ]

    def get_submitted_by_name(self, obj):

        if not obj.submitted_by:
            return None

        return (
            obj.submitted_by.get_full_name()
            or obj.submitted_by.username
        )

    def get_reviewed_by_name(self, obj):

        if not obj.reviewed_by:
            return None

        return (
            obj.reviewed_by.get_full_name()
            or obj.reviewed_by.username
        )

    def get_attachment_count(self, obj):

        return obj.attachments.count()

    def validate_submission_title(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Submission title must contain at least 3 characters."
            )

        return value

    def validate_description(self, value):

        value = value.strip()

        if len(value) < 10:
            raise serializers.ValidationError(
                "Please provide a description with at least 10 characters."
            )

        return value

    def validate_task(self, value):

        if value.status in ["COMPLETED", "CANCELLED"]:
            raise serializers.ValidationError(
                "Cannot create a submission for a completed or cancelled task."
            )

        return value

    def validate(self, attrs):

        request = self.context.get("request")

        if self.instance is None and request:
            task = attrs.get("task")

            if task:
                user = request.user

                is_admin = (
                    user.is_superuser
                    or getattr(user, "role", None) == "ADMIN"
                )

                if not is_admin and task.assigned_to.user_id != user.id:
                    raise serializers.ValidationError({
                        "task": (
                            "You can only submit work for tasks "
                            "assigned to you."
                        )
                    })

        return attrs

    def create(self, validated_data):

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            validated_data["submitted_by"] = request.user

        return super().create(validated_data)


# ======================================================
# SUBMISSION ACTIVITY SERIALIZER
# ======================================================

class SubmissionActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = SubmissionActivity

        fields = [
            "id",
            "submission",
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

        if not obj.performed_by:
            return "System"

        return (
            obj.performed_by.get_full_name()
            or obj.performed_by.username
        )