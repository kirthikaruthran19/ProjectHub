from .models import EmployeeActivity


def log_employee_activity(
    *,
    employee,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None,
):
    """
    Create one audit entry.
    Never pass passwords or other secrets here.
    """

    return EmployeeActivity.objects.create(
        employee=employee,
        performed_by=(
            performed_by
            if getattr(performed_by, "is_authenticated", False)
            else None
        ),
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )


def employee_snapshot(employee):

    user = employee.user

    designation = employee.designation

    return {
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "phone_number": user.phone_number,

        "employee_code": employee.employee_code,

        # Designation relationship
        "designation_id": (
            designation.id if designation else None
        ),

        "designation": (
            designation.name if designation else None
        ),

        "employment_type": employee.employment_type,
        "employment_status": employee.employment_status,

        "joining_date": (
            employee.joining_date.isoformat()
            if employee.joining_date else None
        ),

        "date_of_birth": (
            employee.date_of_birth.isoformat()
            if employee.date_of_birth else None
        ),

        "alternate_phone": employee.alternate_phone,
        "address": employee.address,
        "city": employee.city,
        "state": employee.state,
        "postal_code": employee.postal_code,

        "reporting_manager_id": employee.reporting_manager_id,

        "notes": employee.notes,
    }