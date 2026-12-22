import logging
from functools import partial

from django.conf import settings
from django.db import transaction
from django.template.loader import render_to_string
from django.utils import timezone

from accounts.email_service import send_resend_email

from .models import EmailLog


logger = logging.getLogger(__name__)


# ==========================================================
# DELIVER EMAIL USING RESEND
# ==========================================================

def _deliver_email(log_id, context, template_name):
    """
    Deliver one logged email through Resend
    after the originating database transaction commits.
    """

    try:
        log = EmailLog.objects.get(pk=log_id)

    except EmailLog.DoesNotExist:
        logger.error("EmailLog %s no longer exists", log_id)
        return False

    # Update delivery attempt
    log.attempts += 1
    log.status = EmailLog.Status.QUEUED
    log.error_message = ""

    log.save(
        update_fields=[
            "attempts",
            "status",
            "error_message",
            "updated_at"
        ]
    )

    try:

        # Render existing HTML email template
        html_body = render_to_string(
            template_name,
            context
        )

        # Generate plain-text fallback
        text_body = (
            context.get("text_body")
            or _plain_text_fallback(context)
        )

        # Send through shared Resend service
        result = send_resend_email(
            recipient=log.recipient,
            subject=log.subject,
            text=text_body,
            html=html_body,
        )

        # Extract Resend message ID
        if isinstance(result, dict):
            message_id = result.get("id", "")
        else:
            message_id = getattr(result, "id", "")

        # Update successful delivery
        log.status = EmailLog.Status.SENT
        log.sent_at = timezone.now()
        log.error_message = ""
        log.provider_message_id = str(message_id or "")[:255]

        log.save(
            update_fields=[
                "status",
                "sent_at",
                "error_message",
                "provider_message_id",
                "updated_at"
            ]
        )

        logger.info(
            "ProjectHub email sent successfully. Log ID: %s",
            log_id
        )

        return True

    except Exception as exc:

        logger.exception(
            "ProjectHub Resend email delivery failed for log %s",
            log_id
        )

        log.status = EmailLog.Status.FAILED
        log.error_message = str(exc)[:4000]

        log.save(
            update_fields=[
                "status",
                "error_message",
                "updated_at"
            ]
        )

        return False


# ==========================================================
# PLAIN TEXT EMAIL FALLBACK
# ==========================================================

def _plain_text_fallback(context):

    parts = [
        context.get(
            "heading",
            "ProjectHub notification"
        ),
        context.get("message", "")
    ]

    if context.get("action_url"):

        parts.append(
            f"Open ProjectHub: {context['action_url']}"
        )

    parts.append("Regards, ProjectHub Team")

    return "\n\n".join(
        part for part in parts if part
    )


# ==========================================================
# CREATE AND SEND PROJECTHUB EMAIL
# ==========================================================

def send_projecthub_email(
    *,
    recipient,
    subject,
    event_type=EmailLog.EventType.GENERAL,
    heading,
    message,
    template_name="email_notifications/notification.html",
    context=None,
    created_by=None,
    related_object=None
):
    """
    Create an email audit record and send through Resend
    only after the originating database transaction commits.

    Returns the EmailLog instance.

    Delivery failures are recorded and do not roll back
    the business operation that triggered the notification.
    """

    # Prepare email context
    payload = {
        "heading": heading,
        "message": message,
        "recipient": recipient,
        "project_name": "ProjectHub",
    }

    if context:
        payload.update(context)

    # Related object information
    related_type = ""
    related_id = ""

    if related_object is not None:

        related_type = (
            related_object.__class__.__name__[:80]
        )

        related_id = str(
            getattr(related_object, "pk", "")
        )[:80]

    # Create email audit record
    log = EmailLog.objects.create(
        recipient=recipient,
        subject=subject,
        event_type=event_type,
        status=EmailLog.Status.QUEUED,
        created_by=created_by,
        related_object_type=related_type,
        related_object_id=related_id,
    )

    # Deliver after transaction commits
    transaction.on_commit(
        partial(
            _deliver_email,
            log.pk,
            payload,
            template_name
        )
    )

    return log