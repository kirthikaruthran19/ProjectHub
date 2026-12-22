from .models import TeamActivity


def team_snapshot(team):

    if not team:
        return None

    return {
        "team_code": team.team_code,
        "team_name": team.team_name,
        "description": team.description,
        "department": team.department_id,
        "team_leader": team.team_leader_id,
        "status": team.status,
    }


def log_team_activity(
    team,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None,
):

    return TeamActivity.objects.create(
        team=team,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )


def log_team_member_activity(
    team,
    performed_by,
    action,
    employee,
    description,
    old_value=None,
    new_value=None,
):

    if employee:
        new_value = new_value or {}

        new_value.update({
            "employee_id": employee.id,
            "employee_code": employee.employee_code,
        })

    return log_team_activity(
        team=team,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )