from .models import (
    ProjectWorkflow,
    WorkflowStageExecution,
    WorkflowActivity,
)


def workflow_snapshot(workflow):
    """
    Capture the current workflow details for activity tracking.
    """

    return {
        "id": workflow.id,
        "title": workflow.title,
        "project_id": workflow.project_id,
        "template_id": workflow.template_id,
        "status": workflow.status,
        "start_date": (
            workflow.start_date.isoformat()
            if workflow.start_date else None
        ),
        "target_end_date": (
            workflow.target_end_date.isoformat()
            if workflow.target_end_date else None
        ),
        "actual_end_date": (
            workflow.actual_end_date.isoformat()
            if workflow.actual_end_date else None
        ),
    }


def stage_execution_snapshot(execution):
    """
    Capture the current workflow stage execution details.
    """

    return {
        "id": execution.id,
        "workflow_id": execution.workflow_id,
        "stage_id": execution.stage_id,
        "stage_name": execution.stage.name,
        "status": execution.status,
        "progress": execution.progress,
        "assigned_department_id": execution.assigned_department_id,
        "assigned_team_id": execution.assigned_team_id,
        "assigned_employee_id": execution.assigned_employee_id,
        "start_date": (
            execution.start_date.isoformat()
            if execution.start_date else None
        ),
        "due_date": (
            execution.due_date.isoformat()
            if execution.due_date else None
        ),
        "notes": execution.notes,
    }


def log_workflow_activity(
    workflow,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None,
    stage_execution=None,
):
    """
    Record an activity performed on a project workflow.
    """

    return WorkflowActivity.objects.create(
        workflow=workflow,
        stage_execution=stage_execution,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )


def log_workflow_update(
    workflow,
    performed_by,
    old_value,
    description="Workflow details updated.",
):
    """
    Record workflow changes.
    """

    new_value = workflow_snapshot(workflow)

    if old_value != new_value:
        return log_workflow_activity(
            workflow=workflow,
            performed_by=performed_by,
            action="UPDATED",
            description=description,
            old_value=old_value,
            new_value=new_value,
        )

    return None


def log_stage_activity(
    execution,
    performed_by,
    action,
    description,
    old_value=None,
):
    """
    Record stage execution changes.
    """

    new_value = stage_execution_snapshot(execution)

    return log_workflow_activity(
        workflow=execution.workflow,
        stage_execution=execution,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )