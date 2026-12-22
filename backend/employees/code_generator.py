import re

from .models import Employee


EMPLOYEE_CODE_PREFIX = "EMP"
EMPLOYEE_CODE_WIDTH = 3


def generate_employee_code():
    """
    Return the next available EMP### code.

    Existing employee codes are preserved. The database unique constraint
    remains the final protection against duplicate values.
    """
    existing_codes = Employee.objects.filter(
        employee_code__istartswith=EMPLOYEE_CODE_PREFIX
    ).values_list("employee_code", flat=True)

    highest_number = 0
    for code in existing_codes:
        match = re.fullmatch(rf"{EMPLOYEE_CODE_PREFIX}(\\d+)", code or "", re.IGNORECASE)
        if match:
            highest_number = max(highest_number, int(match.group(1)))

    candidate_number = highest_number + 1
    while True:
        candidate = f"{EMPLOYEE_CODE_PREFIX}{candidate_number:0{EMPLOYEE_CODE_WIDTH}d}"
        if not Employee.objects.filter(employee_code__iexact=candidate).exists():
            return candidate
        candidate_number += 1
