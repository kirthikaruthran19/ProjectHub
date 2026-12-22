from accounts.permissions import IsPasswordChanged

from django.db import transaction
from django.db.models import Q
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

from .models import Employee, EmployeeActivity
from .serializers import EmployeeSerializer, EmployeeActivitySerializer
from .permissions import IsProjectHubAdmin
from .activity_services import log_employee_activity, employee_snapshot
from email_notifications.services import send_projecthub_email
from email_notifications.models import EmailLog


User = get_user_model()


# ==========================================================
# EMPLOYEE VIEWSET
# ==========================================================


class EmployeeViewSet(viewsets.ModelViewSet):

    serializer_class = EmployeeSerializer

    permission_classes = [
        IsAuthenticated,
        IsProjectHubAdmin,
        IsPasswordChanged,
    ]

    queryset = Employee.objects.select_related(
    "user",
    "reporting_manager",
    "designation",
    "designation__department"
).all()

    # ======================================================
    # EMPLOYEE FILTERING AND SEARCH
    # ======================================================

    def get_queryset(self):

        queryset = super().get_queryset()

        # --------------------------------------------------
        # SEARCH
        # --------------------------------------------------

        search = self.request.query_params.get("search")

        if search:

            queryset = queryset.filter(

                Q(employee_code__icontains=search)

                | Q(designation__name__icontains=search)

                | Q(user__username__icontains=search)

                | Q(user__first_name__icontains=search)

                | Q(user__last_name__icontains=search)

                | Q(user__email__icontains=search)
            )

        # --------------------------------------------------
        # EMPLOYMENT STATUS FILTER
        # --------------------------------------------------

        employment_status = self.request.query_params.get(
            "employment_status"
        )

        if employment_status:

            queryset = queryset.filter(
                employment_status=employment_status
            )

        # --------------------------------------------------
        # EMPLOYMENT TYPE FILTER
        # --------------------------------------------------

        employment_type = self.request.query_params.get(
            "employment_type"
        )

        if employment_type:

            queryset = queryset.filter(
                employment_type=employment_type
            )

                # --------------------------------------------------
        # REPORTING MANAGER FILTER
        # --------------------------------------------------

        manager_id = self.request.query_params.get(
            "manager_id"
        )

        if manager_id:

            if manager_id.isdigit():

                queryset = queryset.filter(
                    reporting_manager_id=int(manager_id)
                )

            else:

                queryset = queryset.none()

        # --------------------------------------------------
        # DESIGNATION FILTER
        # --------------------------------------------------

        designation_id = self.request.query_params.get(
            "designation"
        )

        if designation_id:

            if designation_id.isdigit():

                queryset = queryset.filter(
                    designation_id=int(designation_id)
                )

            else:

                queryset = queryset.none()

        return queryset

    # ======================================================
    # PREVIEW NEXT AUTOMATIC EMPLOYEE CODE
    # ======================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="next-code"
    )
    def next_code(self, request):
        from .code_generator import generate_employee_code

        return Response({
            "employee_code": generate_employee_code()
        })

    # ======================================================
    # CREATE EMPLOYEE
    # ======================================================

    @transaction.atomic
    def perform_create(self, serializer):
        employee = serializer.save()
        log_employee_activity(
            employee=employee,
            performed_by=self.request.user,
            action=EmployeeActivity.Action.CREATED,
            description="Employee profile and account created.",
            new_value=employee_snapshot(employee),
        )
        if employee.user.email:
            send_projecthub_email(
                recipient=employee.user.email,
                subject="Welcome to ProjectHub",
                event_type=EmailLog.EventType.WELCOME,
                heading="Welcome to ProjectHub",
                message=(
                    f"Hello {employee.user.get_full_name() or employee.user.username}, "
                    "your ProjectHub account has been created. Please sign in "
                    "using the account details provided by your administrator."
                ),
                context={
                    "employee_name": employee.user.get_full_name() or employee.user.username,
                    "username": employee.user.username,
                },
                created_by=self.request.user,
                related_object=employee,
            )

    # ======================================================
    # UPDATE EMPLOYEE
    # ======================================================

    @transaction.atomic
    def perform_update(self, serializer):
        employee = self.get_object()
        old_data = employee_snapshot(employee)
        employee = serializer.save()
        new_data = employee_snapshot(employee)
        changed_old = {}
        changed_new = {}
        for field, old_value in old_data.items():
            if old_value != new_data.get(field):
                changed_old[field] = old_value
                changed_new[field] = new_data.get(field)

        if changed_new:
            log_employee_activity(
                employee=employee,
                performed_by=self.request.user,
                action=EmployeeActivity.Action.UPDATED,
                description="Employee information updated.",
                old_value=changed_old,
                new_value=changed_new,
            )

    # ======================================================
    # DEACTIVATE EMPLOYEE ACCOUNT
    # ======================================================

    @action(
        detail=True,
        methods=["patch"],
        url_path="deactivate"
    )
    @transaction.atomic
    def deactivate(self, request, pk=None):

        employee = self.get_object()

        employee.employment_status = (
            Employee.EmploymentStatus.INACTIVE
        )

        employee.save(update_fields=[
            "employment_status",
            "updated_at"
        ])

        employee.user.is_active = False

        employee.user.save(update_fields=[
            "is_active"
        ])

        log_employee_activity(
            employee=employee,
            performed_by=request.user,
            action=EmployeeActivity.Action.DEACTIVATED,
            description="Employee account deactivated.",
            old_value={"is_account_active": True, "employment_status": "ACTIVE"},
            new_value={"is_account_active": False, "employment_status": employee.employment_status},
        )

        return Response({
            "success": True,
            "message": "Employee account deactivated successfully."
        })

    # ======================================================
    # ACTIVATE EMPLOYEE ACCOUNT
    # ======================================================

    @action(
        detail=True,
        methods=["patch"],
        url_path="activate"
    )
    @transaction.atomic
    def activate(self, request, pk=None):

        employee = self.get_object()

        employee.employment_status = (
            Employee.EmploymentStatus.ACTIVE
        )

        employee.save(update_fields=[
            "employment_status",
            "updated_at"
        ])

        employee.user.is_active = True

        employee.user.save(update_fields=[
            "is_active"
        ])

        log_employee_activity(
            employee=employee,
            performed_by=request.user,
            action=EmployeeActivity.Action.ACTIVATED,
            description="Employee account activated.",
            old_value={"is_account_active": False},
            new_value={"is_account_active": True, "employment_status": employee.employment_status},
        )

        return Response({
            "success": True,
            "message": "Employee account activated successfully."
        })

    # ======================================================
    # RESET EMPLOYEE PASSWORD
    # ======================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="reset-password"
    )
    @transaction.atomic
    def reset_password(self, request, pk=None):

        employee = self.get_object()

        temporary_password = request.data.get(
            "temporary_password"
        )

        if not temporary_password:

            return Response({

                "success": False,

                "message": "Temporary password is required."

            }, status=status.HTTP_400_BAD_REQUEST)

        try:

            validate_password(
                temporary_password,
                user=employee.user
            )

        except ValidationError as error:

            return Response({

                "success": False,

                "message": "Password validation failed.",

                "errors": error.messages

            }, status=status.HTTP_400_BAD_REQUEST)

        user = employee.user

        user.set_password(temporary_password)

        user.is_first_login = True

        user.save(update_fields=[
            "password",
            "is_first_login"
        ])

        log_employee_activity(
            employee=employee,
            performed_by=request.user,
            action=EmployeeActivity.Action.PASSWORD_RESET,
            description="Employee password reset by an administrator. Password value was not recorded.",
        )

        return Response({

            "success": True,

            "message": (
                "Temporary password has been set. "
                "The employee must change it on their next login."
            )

        }, status=status.HTTP_200_OK)

    # ======================================================
    # LIST AVAILABLE REPORTING MANAGERS
    # ======================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="available-managers"
    )
    def available_managers(self, request):

        managers = User.objects.filter(

            is_active=True,

            role__in=[
                User.Role.TEAM_LEAD,
                User.Role.PROJECT_MANAGER,
                User.Role.PROJECT_LEAD,
            ]

        ).order_by(
            "first_name",
            "username"
        )

        data = [

            {
                "id": manager.id,

                "username": manager.username,

                "full_name": (
                    manager.get_full_name() or manager.username
                ),

                "email": manager.email,

                "role": manager.role,
            }

            for manager in managers
        ]

        return Response(data)

    # ======================================================
    # ASSIGN OR CHANGE REPORTING MANAGER
    # ======================================================

    @action(
        detail=True,
        methods=["patch"],
        url_path="assign-manager"
    )
    @transaction.atomic
    def assign_manager(self, request, pk=None):

        employee = self.get_object()

        manager_id = request.data.get(
            "manager_id"
        )

        if manager_id is None:

            return Response({

                "success": False,

                "message": "Manager ID is required."

            }, status=status.HTTP_400_BAD_REQUEST)

        try:

            manager_id = int(manager_id)

            manager = User.objects.get(

                id=manager_id,

                is_active=True,

                role__in=[
                    User.Role.TEAM_LEAD,
                    User.Role.PROJECT_MANAGER,
                ]
            )

        except (
            User.DoesNotExist,
            ValueError,
            TypeError
        ):

            return Response({

                "success": False,

                "message": "Invalid or inactive reporting manager."

            }, status=status.HTTP_400_BAD_REQUEST)

        # --------------------------------------------------
        # PREVENT SELF ASSIGNMENT
        # --------------------------------------------------

        if manager.id == employee.user_id:

            return Response({

                "success": False,

                "message": (
                    "An employee cannot be their own reporting manager."
                )

            }, status=status.HTTP_400_BAD_REQUEST)

        # --------------------------------------------------
        # ASSIGN MANAGER
        # --------------------------------------------------

        previous_manager = employee.reporting_manager
        employee.reporting_manager = manager

        employee.save(update_fields=[
            "reporting_manager",
            "updated_at"
        ])

        if previous_manager is None:
            activity_action = EmployeeActivity.Action.MANAGER_ASSIGNED
            activity_description = f"Reporting manager {manager.get_full_name() or manager.username} assigned."
        else:
            activity_action = EmployeeActivity.Action.MANAGER_CHANGED
            activity_description = (
                f"Reporting manager changed from "
                f"{previous_manager.get_full_name() or previous_manager.username} "
                f"to {manager.get_full_name() or manager.username}."
            )

        log_employee_activity(
            employee=employee,
            performed_by=request.user,
            action=activity_action,
            description=activity_description,
            old_value={
                "reporting_manager_id": previous_manager.id if previous_manager else None,
                "reporting_manager_name": (
                    previous_manager.get_full_name() or previous_manager.username
                    if previous_manager else None
                ),
            },
            new_value={
                "reporting_manager_id": manager.id,
                "reporting_manager_name": manager.get_full_name() or manager.username,
            },
        )

        return Response({

            "success": True,

            "message": "Reporting manager assigned successfully.",

            "manager": {

                "id": manager.id,

                "username": manager.username,

                "full_name": (
                    manager.get_full_name() or manager.username
                ),

                "email": manager.email,

                "role": manager.role,
            }

        }, status=status.HTTP_200_OK)

    # ======================================================
    # REMOVE REPORTING MANAGER
    # ======================================================

    @action(
        detail=True,
        methods=["patch"],
        url_path="remove-manager"
    )
    @transaction.atomic
    def remove_manager(self, request, pk=None):

        employee = self.get_object()

        if employee.reporting_manager is None:

            return Response({

                "success": False,

                "message": (
                    "No reporting manager is currently assigned."
                )

            }, status=status.HTTP_400_BAD_REQUEST)

        previous_manager = employee.reporting_manager
        employee.reporting_manager = None

        employee.save(update_fields=[
            "reporting_manager",
            "updated_at"
        ])

        log_employee_activity(
            employee=employee,
            performed_by=request.user,
            action=EmployeeActivity.Action.MANAGER_REMOVED,
            description=f"Reporting manager {previous_manager.get_full_name() or previous_manager.username} removed.",
            old_value={
                "reporting_manager_id": previous_manager.id,
                "reporting_manager_name": previous_manager.get_full_name() or previous_manager.username,
            },
            new_value={"reporting_manager_id": None, "reporting_manager_name": None},
        )

        return Response({

            "success": True,

            "message": "Reporting manager removed successfully."

        }, status=status.HTTP_200_OK)

    # ======================================================
    # EMPLOYEE ACTIVITY HISTORY (ADMIN ONLY)
    # ======================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="activity-history",
    )
    def activity_history(self, request, pk=None):
        employee = self.get_object()
        queryset = EmployeeActivity.objects.filter(
            employee=employee
        ).select_related("performed_by", "employee").order_by("-created_at", "-id")

        action_filter = request.query_params.get("action")
        if action_filter:
            queryset = queryset.filter(action=action_filter)

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = EmployeeActivitySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = EmployeeActivitySerializer(queryset, many=True)
        return Response(serializer.data)


# ======================================================
# EMPLOYEE SELF PROFILE
# ======================================================


class EmployeeSelfProfileAPIView(APIView):
    permission_classes = [IsAuthenticated, IsPasswordChanged]

    def get(self, request):
        if getattr(request.user, "role", None) != "EMPLOYEE":
            return Response(
                {"detail": "Employee access only."},
                status=status.HTTP_403_FORBIDDEN,
            )

        employee = Employee.objects.select_related(
            "user", "designation", "designation__department", "reporting_manager"
        ).filter(user=request.user).first()

        if employee is None:
            return Response(
                {"detail": "Employee profile has not been created. Contact your administrator."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = EmployeeSerializer(employee, context={"request": request})
        return Response(serializer.data)
