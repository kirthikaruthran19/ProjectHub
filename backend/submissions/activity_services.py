from .models import SubmissionActivity


def submission_snapshot(submission):
    """Capture submission data before an update."""

    return {
        "id": submission.id,
        "task_id": submission.task_id,
        "submission_title": submission.submission_title,
        "description": submission.description,
        "status": submission.status,
        "submitted_by_id": submission.submitted_by_id,
        "reviewed_by_id": submission.reviewed_by_id,
        "review_comments": submission.review_comments,
        "revision_number": submission.revision_number,
    }


def log_submission_activity(
    submission,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None,
):
    """Create a submission activity record."""

    return SubmissionActivity.objects.create(
        submission=submission,
        performed_by=performed_by,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )


def log_submission_update(
    submission,
    performed_by,
    old_value,
    description="Submission updated.",
):
    """Log changes made to a submission."""

    new_value = submission_snapshot(submission)

    if old_value == new_value:
        return None

    return log_submission_activity(
        submission=submission,
        performed_by=performed_by,
        action="UPDATED",
        description=description,
        old_value=old_value,
        new_value=new_value,
    )