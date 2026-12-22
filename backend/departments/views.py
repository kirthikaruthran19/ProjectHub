from accounts.permissions import IsPasswordChanged

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Department
from .serializers import DepartmentSerializer
from .permissions import IsProjectHubAdmin



class DepartmentViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = [IsProjectHubAdmin, IsPasswordChanged]

    queryset = Department.objects.select_related(
        "department_head"
    ).all()

    def get_queryset(self):
        queryset = super().get_queryset()

        # Search by department name or code
        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                name__icontains=search
            ) | queryset.filter(
                code__icontains=search
            )

        # Filter by status
        department_status = self.request.query_params.get("status")

        if department_status:
            queryset = queryset.filter(
                status=department_status.upper()
            )

        return queryset.distinct().order_by("name")

    def perform_create(self, serializer):
        serializer.save()

    def perform_update(self, serializer):
        serializer.save()

    @action(detail=True, methods=["patch"])
    def activate(self, request, pk=None):
        department = self.get_object()
        department.status = "ACTIVE"
        department.save(update_fields=["status", "updated_at"])

        return Response({
            "message": "Department activated successfully.",
            "department": DepartmentSerializer(department).data
        })

    @action(detail=True, methods=["patch"])
    def deactivate(self, request, pk=None):
        department = self.get_object()
        department.status = "INACTIVE"
        department.save(update_fields=["status", "updated_at"])

        return Response({
            "message": "Department deactivated successfully.",
            "department": DepartmentSerializer(department).data
        })
