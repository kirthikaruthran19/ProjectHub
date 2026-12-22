from .models import Task, TaskActivity


# ==========================================================
# TASK SNAPSHOT
# ==========================================================

def task_snapshot(task):
    """
    Capture the current task information
    before or after an update.
    """

    return {
        "task_code": task.task_code,
        "title": task.title,
        "description": task.description,
        "project": task.project_id,
        "team": task.team_id,
        "assigned_to": task.assigned_to_id,
        "start_date": (
            task.start_date.isoformat()
            if task.start_date else None
        ),
        "due_date": (
            task.due_date.isoformat()
            if task.due_date else None
        ),
        "priority": task.priority,
        "status": task.status,
        "progress": task.progress,
        "estimated_hours": str(task.estimated_hours),
        "actual_hours": str(task.actual_hours),
    }


# ==========================================================
# LOG TASK ACTIVITY
# ==========================================================

def log_task_activity(
    task,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None
):
    """
    Create a TaskActivity record.
    """

    return TaskActivity.objects.create(
        task=task,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )


# ==========================================================
# DETECT TASK CHANGES
# ==========================================================

def detect_task_changes(old_data, new_data):
    """
    Return a dictionary containing changed fields.
    """

    changes = {}

    for field, new_value in new_data.items():

        old_value = old_data.get(field)

        if old_value != new_value:
            changes[field] = {
                "old": old_value,
                "new": new_value,
            }

    return changes


# ==========================================================
# LOG TASK UPDATE
# ==========================================================

def log_task_update(
    task,
    performed_by,
    old_data,
    new_data
):
    """
    Automatically identify and record task updates.
    """

    changes = detect_task_changes(
        old_data,
        new_data
    )

    if not changes:
        return None

    changed_fields = list(changes.keys())

    if "assigned_to" in changed_fields:
        action = "REASSIGNED"

    elif "status" in changed_fields:
        action = "STATUS_CHANGED"

    elif "progress" in changed_fields:
        action = "PROGRESS_UPDATED"

    elif "priority" in changed_fields:
        action = "PRIORITY_CHANGED"

    else:
        action = "UPDATED"

    description = (
        "Updated task fields: "
        + ", ".join(changed_fields)
    )

    return log_task_activity(
        task=task,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value={
            field: values["old"]
            for field, values in changes.items()
        },
        new_value={
            field: values["new"]
            for field, values in changes.items()
        },
    )