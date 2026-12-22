from .models import ProjectActivity


def project_snapshot(project):
    """
    Capture important project fields before or after an update.
    """

    if not project:
        return None

    return {
        "project_code": project.project_code,
        "project_name": project.project_name,
        "client": project.client_id,
        "project_manager": project.project_manager_id,
        "start_date": (
            project.start_date.isoformat()
            if project.start_date else None
        ),
        "end_date": (
            project.end_date.isoformat()
            if project.end_date else None
        ),
        "budget": str(project.budget),
        "priority": project.priority,
        "status": project.status,
        "progress": project.progress,
    }


def log_project_activity(
    project,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None
):
    """
    Create a project activity history record.
    """

    return ProjectActivity.objects.create(
        project=project,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )