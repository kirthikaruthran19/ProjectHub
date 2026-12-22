from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Q, Count
from django.db.models.deletion import ProtectedError

from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Designation
from .serializers import DesignationSerializer

from employees.permissions import IsProjectHubAdmin



class DesignationViewSet(viewsets.ModelViewSet):

    serializer_class = DesignationSerializer

    permission_classes = [
        IsAuthenticated,
        IsProjectHubAdmin,
        IsPasswordChanged,
    ]

    queryset = (
        Designation.objects
        .select_related("department")
        .annotate(
            employee_count=Count(
                "employees",
                distinct=True
            )
        )
    )

    # ======================================================
    # GET QUERYSET
    # Search, Department Filter, Status Filter
    # ======================================================

    def get_queryset(self):

        queryset = super().get_queryset()

        # --------------------------------------------------
        # SEARCH BY NAME, CODE OR DEPARTMENT
        # --------------------------------------------------

        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(code__icontains=search)
                | Q(department__name__icontains=search)
            )

        # --------------------------------------------------
        # FILTER BY DEPARTMENT
        # --------------------------------------------------

        department_id = self.request.query_params.get(
            "department_id"
        )

        if department_id:

            if department_id.isdigit():

                queryset = queryset.filter(
                    department_id=int(department_id)
                )

            else:
                queryset = queryset.none()

        # --------------------------------------------------
        # FILTER BY STATUS
        # --------------------------------------------------

        designation_status = self.request.query_params.get(
            "status"
        )

        if designation_status in ["ACTIVE", "INACTIVE"]:

            queryset = queryset.filter(
                status=designation_status
            )

        # --------------------------------------------------
        # ORDERING
        # --------------------------------------------------

        return queryset.order_by("name")

    # ======================================================
    # CREATE DESIGNATION
    # ======================================================

    @transaction.atomic
    def perform_create(self, serializer):

        serializer.save()

    # ======================================================
    # UPDATE DESIGNATION
    # ======================================================

    @transaction.atomic
    def perform_update(self, serializer):

        serializer.save()

    # ======================================================
    # DELETE DESIGNATION
    # Prevent deletion when employees are assigned
    # ======================================================

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):

        designation = self.get_object()

        # --------------------------------------------------
        # CHECK ASSIGNED EMPLOYEES
        # --------------------------------------------------

        employee_count = designation.employees.count()

        if employee_count > 0:

            return Response(
                {
                    "success": False,
                    "message": (
                        "This designation cannot be deleted "
                        "because employees are assigned to it."
                    ),
                    "employee_count": employee_count,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # --------------------------------------------------
        # DELETE DESIGNATION
        # --------------------------------------------------

        try:

            designation.delete()

            return Response(
                {
                    "success": True,
                    "message": (
                        "Designation deleted successfully."
                    ),
                },
                status=status.HTTP_200_OK
            )

        except ProtectedError:

            # ------------------------------------------------
            # HANDLE PROTECTED FOREIGN KEY
            # ------------------------------------------------

            employee_count = designation.employees.count()

            return Response(
                {
                    "success": False,
                    "message": (
                        "This designation cannot be deleted "
                        "because it is currently assigned "
                        "to employees."
                    ),
                    "employee_count": employee_count,
                },
                status=status.HTTP_400_BAD_REQUEST
            )
