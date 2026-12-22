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



class EmailConfigurationStatusView(APIView):
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    def get(self, request):
        configured = bool(
            settings.EMAIL_HOST and settings.EMAIL_PORT
            and settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD
            and settings.DEFAULT_FROM_EMAIL
        )
        return Response({
            "success": True,
            "configured": configured,
            "provider": "SMTP",
            "host": settings.EMAIL_HOST,
            "port": settings.EMAIL_PORT,
            "use_tls": settings.EMAIL_USE_TLS,
            "sender_email": settings.DEFAULT_FROM_EMAIL,
            "password_configured": bool(settings.EMAIL_HOST_PASSWORD),
        })



class SendTestEmailView(APIView):
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    def post(self, request):
        recipient = str(request.data.get("recipient", "")).strip()
        try:
            validate_email(recipient)
        except ValidationError:
            return Response({
                "success": False,
                "message": "Enter a valid recipient email address.",
            }, status=status.HTTP_400_BAD_REQUEST)

        log = send_projecthub_email(
            recipient=recipient,
            subject="ProjectHub SMTP test email",
            event_type=EmailLog.EventType.TEST,
            heading="Your ProjectHub email integration is working",
            message="This is a test email sent from the ProjectHub administration settings.",
            created_by=request.user,
        )
        # transaction.on_commit runs immediately for this standalone request.
        log.refresh_from_db()
        if log.status == EmailLog.Status.SENT:
            return Response({
                "success": True,
                "message": "Test email sent successfully.",
                "email": EmailLogSerializer(log).data,
            })
        return Response({
            "success": False,
            "message": "Test email could not be sent. Check SMTP configuration and email logs.",
            "email": EmailLogSerializer(log).data,
        }, status=status.HTTP_502_BAD_GATEWAY)



class EmailLogListView(generics.ListAPIView):
    serializer_class = EmailLogSerializer
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]
    queryset = EmailLog.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        status_filter = self.request.query_params.get("status")
        event_type = self.request.query_params.get("event_type")
        if status_filter in EmailLog.Status.values:
            queryset = queryset.filter(status=status_filter)
        if event_type in EmailLog.EventType.values:
            queryset = queryset.filter(event_type=event_type)
        return queryset
