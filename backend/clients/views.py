from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Q
from django.db.models.deletion import ProtectedError

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Client
from .serializers import ClientSerializer, ClientActivitySerializer
from .permissions import IsAdminOrProjectManagerReadOnly
from .activity_services import (
    client_snapshot,
    log_client_activity,
)



class ClientViewSet(viewsets.ModelViewSet):

    serializer_class = ClientSerializer

    permission_classes = [
    IsAuthenticated,
    IsAdminOrProjectManagerReadOnly,
        IsPasswordChanged,
    ]
    queryset = Client.objects.select_related("created_by").all()

    def get_queryset(self):
        queryset = super().get_queryset()

        # Search
        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                Q(client_code__icontains=search)
                | Q(company_name__icontains=search)
                | Q(contact_person__icontains=search)
                | Q(email__icontains=search)
                | Q(phone_number__icontains=search)
            )

        # Status filter
        client_status = self.request.query_params.get("status")

        if client_status in ["ACTIVE", "INACTIVE"]:
            queryset = queryset.filter(status=client_status)

        # Industry filter
        industry = self.request.query_params.get("industry")

        if industry:
            queryset = queryset.filter(
                industry__icontains=industry
            )

        return queryset.order_by("company_name")

    # CREATE CLIENT
    @transaction.atomic
    def perform_create(self, serializer):

        client = serializer.save(
            created_by=self.request.user
        )

        log_client_activity(
            client=client,
            performed_by=self.request.user,
            action="CREATED",
            description=f"Client {client.company_name} created.",
            new_value=client_snapshot(client),
        )

    # UPDATE CLIENT
    @transaction.atomic
    def perform_update(self, serializer):

        old_client = self.get_object()
        old_data = client_snapshot(old_client)

        client = serializer.save()

        new_data = client_snapshot(client)

        if old_data != new_data:

            if (
                old_data["status"] != new_data["status"]
                and new_data["status"] == "ACTIVE"
            ):
                action_type = "ACTIVATED"
                description = (
                    f"Client {client.company_name} activated."
                )

            elif (
                old_data["status"] != new_data["status"]
                and new_data["status"] == "INACTIVE"
            ):
                action_type = "DEACTIVATED"
                description = (
                    f"Client {client.company_name} deactivated."
                )

            else:
                action_type = "UPDATED"
                description = (
                    f"Client {client.company_name} details updated."
                )

            log_client_activity(
                client=client,
                performed_by=self.request.user,
                action=action_type,
                description=description,
                old_value=old_data,
                new_value=new_data,
            )

    # ACTIVATE CLIENT
    @action(
        detail=True,
        methods=["post"],
        url_path="activate"
    )
    @transaction.atomic
    def activate(self, request, pk=None):

        client = self.get_object()

        if client.status == "ACTIVE":
            return Response(
                {
                    "success": True,
                    "message": "Client is already active."
                },
                status=status.HTTP_200_OK
            )

        old_data = client_snapshot(client)

        client.status = "ACTIVE"
        client.save(update_fields=["status", "updated_at"])

        log_client_activity(
            client=client,
            performed_by=request.user,
            action="ACTIVATED",
            description=f"Client {client.company_name} activated.",
            old_value=old_data,
            new_value=client_snapshot(client),
        )

        return Response({
            "success": True,
            "message": "Client activated successfully.",
            "data": ClientSerializer(client).data,
        })

    # DEACTIVATE CLIENT
    @action(
        detail=True,
        methods=["post"],
        url_path="deactivate"
    )
    @transaction.atomic
    def deactivate(self, request, pk=None):

        client = self.get_object()

        if client.status == "INACTIVE":
            return Response(
                {
                    "success": True,
                    "message": "Client is already inactive."
                },
                status=status.HTTP_200_OK
            )

        old_data = client_snapshot(client)

        client.status = "INACTIVE"
        client.save(update_fields=["status", "updated_at"])

        log_client_activity(
            client=client,
            performed_by=request.user,
            action="DEACTIVATED",
            description=f"Client {client.company_name} deactivated.",
            old_value=old_data,
            new_value=client_snapshot(client),
        )

        return Response({
            "success": True,
            "message": "Client deactivated successfully.",
            "data": ClientSerializer(client).data,
        })

    # CLIENT ACTIVITY HISTORY
    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history"
    )
    def activity_history(self, request, pk=None):

        client = self.get_object()

        activities = client.activities.select_related(
            "performed_by"
        ).all()

        serializer = ClientActivitySerializer(
            activities,
            many=True
        )

        return Response({
            "success": True,
            "count": activities.count(),
            "data": serializer.data,
        })

    # DELETE CLIENT
    @transaction.atomic
    def destroy(self, request, *args, **kwargs):

        client = self.get_object()

        try:
            client.delete()

            return Response(
                {
                    "success": True,
                    "message": "Client deleted successfully."
                },
                status=status.HTTP_200_OK
            )

        except ProtectedError:
            return Response(
                {
                    "success": False,
                    "message": (
                        "This client cannot be deleted because "
                        "it is associated with existing projects."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )
