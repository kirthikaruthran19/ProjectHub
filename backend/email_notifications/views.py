from accounts.permissions import IsPasswordChanged

from django.conf import settings
from django.core.validators import validate_email
from django.core.exceptions import ValidationError

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import EmailLog
from .permissions import IsProjectHubAdmin
from .serializers import EmailLogSerializer
from .services import send_projecthub_email


# ==========================================================
# EMAIL CONFIGURATION STATUS
# ==========================================================

class EmailConfigurationStatusView(APIView):

    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    def get(self, request):

        api_key_configured = bool(
            getattr(settings, "RESEND_API_KEY", "")
        )

        sender_configured = bool(
            getattr(settings, "RESEND_FROM_EMAIL", "")
        )

        configured = (
            api_key_configured
            and sender_configured
        )

        return Response(
            {
                "success": True,
                "configured": configured,
                "provider": "Resend",
                "sender_email": getattr(
                    settings,
                    "RESEND_FROM_EMAIL",
                    ""
                ),
                "api_key_configured": api_key_configured,
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# SEND TEST EMAIL
# ==========================================================

class SendTestEmailView(APIView):

    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    def post(self, request):

        recipient = str(
            request.data.get("recipient", "")
        ).strip()

        try:
            validate_email(recipient)

        except ValidationError:
            return Response(
                {
                    "success": False,
                    "message": "Enter a valid recipient email address.",
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check Resend configuration
        if not (
            getattr(settings, "RESEND_API_KEY", "")
            and getattr(settings, "RESEND_FROM_EMAIL", "")
        ):
            return Response(
                {
                    "success": False,
                    "message": "Resend email configuration is incomplete.",
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Create and send test email
        log = send_projecthub_email(
            recipient=recipient,
            subject="ProjectHub Resend Test Email",
            event_type=EmailLog.EventType.TEST,
            heading="Your ProjectHub email integration is working",
            message=(
                "This is a test email sent from "
                "the ProjectHub administration settings."
            ),
            created_by=request.user,
        )

        # Refresh delivery status
        log.refresh_from_db()

        if log.status == EmailLog.Status.SENT:

            return Response(
                {
                    "success": True,
                    "message": "Test email sent successfully through Resend.",
                    "provider": "Resend",
                    "email": EmailLogSerializer(log).data,
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "message": (
                    "Test email could not be sent. "
                    "Check Resend configuration and email logs."
                ),
                "provider": "Resend",
                "email": EmailLogSerializer(log).data,
            },
            status=status.HTTP_502_BAD_GATEWAY
        )


# ==========================================================
# EMAIL LOG LIST
# ==========================================================

class EmailLogListView(generics.ListAPIView):

    serializer_class = EmailLogSerializer

    permission_classes = [
        IsProjectHubAdmin,
        IsPasswordChanged
    ]

    queryset = EmailLog.objects.all()

    def get_queryset(self):

        queryset = super().get_queryset()

        status_filter = self.request.query_params.get("status")

        event_type = self.request.query_params.get("event_type")

        if status_filter in EmailLog.Status.values:

            queryset = queryset.filter(
                status=status_filter
            )

        if event_type in EmailLog.EventType.values:

            queryset = queryset.filter(
                event_type=event_type
            )

        return queryset