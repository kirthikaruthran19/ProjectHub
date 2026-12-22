from accounts.permissions import IsPasswordChanged

from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from rest_framework.parsers import (
    JSONParser,
    MultiPartParser,
    FormParser,
)

from .models import (
    GeneralSettings,
    SecuritySettings,
    ChatSettings,
    SettingsActivity,
)

from .serializers import (
    GeneralSettingsSerializer,
    SecuritySettingsSerializer,
    ChatSettingsSerializer,
)

from .activity_serializers import (
    SettingsActivitySerializer,
)

from .activity_services import (
    log_settings_activity,
)

from .permissions import IsProjectHubAdmin


# ==========================================================
# BASE SETTINGS API
# ==========================================================


class BaseSettingsAPIView(APIView):

    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    model = None
    serializer_class = None
    section = None

    # ------------------------------------------------------
    # GET OR CREATE SETTINGS
    # ------------------------------------------------------

    def get_settings(self):

        instance, created = self.model.objects.get_or_create(
            pk=1
        )

        return instance

    # ------------------------------------------------------
    # GET SETTINGS
    # ------------------------------------------------------

    def get(self, request):

        instance = self.get_settings()

        serializer = self.serializer_class(instance)

        return Response(
            {
                "message": "Settings retrieved successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_200_OK
        )

    # ------------------------------------------------------
    # PUT SETTINGS
    # ------------------------------------------------------

    def put(self, request):

        return self.update_settings(
            request,
            partial=False
        )

    # ------------------------------------------------------
    # PATCH SETTINGS
    # ------------------------------------------------------

    def patch(self, request):

        return self.update_settings(
            request,
            partial=True
        )

    # ------------------------------------------------------
    # UPDATE SETTINGS WITH ACTIVITY LOGGING
    # ------------------------------------------------------

    @transaction.atomic
    def update_settings(self, request, partial=False):

        instance = self.model.objects.select_for_update().get_or_create(
            pk=1
        )[0]

        # Capture previous values

        old_serializer = self.serializer_class(instance)

        old_value = dict(old_serializer.data)

        # Validate incoming data

        serializer = self.serializer_class(
            instance,
            data=request.data,
            partial=partial
        )

        serializer.is_valid(
            raise_exception=True
        )

        # Save updated settings

        updated_instance = serializer.save(
            updated_by=request.user
        )

        # Capture updated values

        updated_serializer = self.serializer_class(
            updated_instance
        )

        new_value = dict(updated_serializer.data)

        # Create activity history

        log_settings_activity(
            performed_by=request.user,
            section=self.section,
            old_value=old_value,
            new_value=new_value,
        )

        return Response(
            {
                "message": "Settings updated successfully.",
                "data": new_value,
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# GENERAL SETTINGS API
# ==========================================================


class GeneralSettingsAPIView(BaseSettingsAPIView):

    model = GeneralSettings

    serializer_class = GeneralSettingsSerializer

    section = "GENERAL"

    parser_classes = [
        JSONParser,
        MultiPartParser,
        FormParser,
    ]


# ==========================================================
# SECURITY SETTINGS API
# ==========================================================


class SecuritySettingsAPIView(BaseSettingsAPIView):

    model = SecuritySettings

    serializer_class = SecuritySettingsSerializer

    section = "SECURITY"


# ==========================================================
# CHAT SETTINGS API
# ==========================================================


class ChatSettingsAPIView(BaseSettingsAPIView):

    model = ChatSettings

    serializer_class = ChatSettingsSerializer

    section = "CHAT"


# ==========================================================
# ALL SETTINGS API
# ==========================================================


class AllSettingsAPIView(APIView):

    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    # ------------------------------------------------------
    # GET ALL SETTINGS
    # ------------------------------------------------------

    def get(self, request):

        general, _ = GeneralSettings.objects.get_or_create(
            pk=1
        )

        security, _ = SecuritySettings.objects.get_or_create(
            pk=1
        )

        chat, _ = ChatSettings.objects.get_or_create(
            pk=1
        )

        return Response(
            {
                "message": "All settings retrieved successfully.",

                "general": GeneralSettingsSerializer(
                    general
                ).data,

                "security": SecuritySettingsSerializer(
                    security
                ).data,

                "chat": ChatSettingsSerializer(
                    chat
                ).data,
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# SETTINGS ACTIVITY HISTORY API
# ==========================================================


class SettingsActivityAPIView(APIView):

    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    # ------------------------------------------------------
    # GET SETTINGS ACTIVITY HISTORY
    # ------------------------------------------------------

    def get(self, request):

        activities = SettingsActivity.objects.select_related(
            "performed_by"
        ).all()

        # Filter by settings section

        section = request.query_params.get("section")

        if section:

            section = section.upper()

            valid_sections = [
                "GENERAL",
                "SECURITY",
                "CHAT",
            ]

            if section not in valid_sections:

                return Response(
                    {
                        "message": "Invalid settings section.",
                        "allowed_sections": valid_sections,
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            activities = activities.filter(
                section=section
            )

        # Search activity description

        search = request.query_params.get("search")

        if search:

            activities = activities.filter(
                description__icontains=search
            )

        # Serialize results

        serializer = SettingsActivitySerializer(
            activities,
            many=True
        )

        return Response(
            {
                "count": activities.count(),
                "results": serializer.data,
            },
            status=status.HTTP_200_OK
        )
