import logging
from functools import partial

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from django.template.loader import render_to_string
from django.utils import timezone

from .models import EmailLog

logger = logging.getLogger(__name__)


def _deliver_email(log_id, context, template_name):
    """Deliver one logged email after its originating DB transaction commits."""
    try:
        log = EmailLog.objects.get(pk=log_id)
    except EmailLog.DoesNotExist:
        logger.error("EmailLog %s no longer exists", log_id)
        return False

    log.attempts += 1
    log.status = EmailLog.Status.QUEUED
    log.error_message = ""
    log.save(update_fields=["attempts", "status", "error_message", "updated_at"])

    if not settings.EMAIL_HOST_USER or not settings.DEFAULT_FROM_EMAIL:
        log.status = EmailLog.Status.FAILED
        log.error_message = "Email is not configured. Set EMAIL_HOST_USER, EMAIL_HOST_PASSWORD and DEFAULT_FROM_EMAIL."
        log.save(update_fields=["status", "error_message", "updated_at"])
        return False

    try:
        html_body = render_to_string(template_name, context)
        text_body = context.get("text_body") or _plain_text_fallback(context)
        message = EmailMultiAlternatives(
            subject=log.subject,
            body=text_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[log.recipient],
        )
        message.attach_alternative(html_body, "text/html")
        sent_count = message.send(fail_silently=False)
        if sent_count != 1:
            raise RuntimeError("Email backend did not confirm delivery.")

        log.status = EmailLog.Status.SENT
        log.sent_at = timezone.now()
        log.error_message = ""
        log.save(update_fields=["status", "sent_at", "error_message", "updated_at"])
        return True
    except Exception as exc:
        logger.exception("ProjectHub email delivery failed for log %s", log_id)
        log.status = EmailLog.Status.FAILED
        log.error_message = str(exc)[:4000]
        log.save(update_fields=["status", "error_message", "updated_at"])
        return False


def _plain_text_fallback(context):
    parts = [context.get("heading", "ProjectHub notification"), context.get("message", "")]
    if context.get("action_url"):
        parts.append(f"Open ProjectHub: {context['action_url']}")
    parts.append("Regards, ProjectHub Team")
    return "\n\n".join(part for part in parts if part)


def send_projecthub_email(*, recipient, subject, event_type=EmailLog.EventType.GENERAL,
                          heading, message, template_name="email_notifications/notification.html",
                          context=None, created_by=None, related_object=None):
    """Create an audit record and send only after the caller's transaction commits.

    Returns the EmailLog. Delivery failures are recorded and do not roll back
    the business operation that triggered the notification.
    """
    payload = {
        "heading": heading,
        "message": message,
        "recipient": recipient,
        "project_name": "ProjectHub",
    }
    if context:
        payload.update(context)

    related_type = related_id = ""
    if related_object is not None:
        related_type = related_object.__class__.__name__[:80]
        related_id = str(getattr(related_object, "pk", ""))[:80]

    log = EmailLog.objects.create(
        recipient=recipient,
        subject=subject,
        event_type=event_type,
        status=EmailLog.Status.QUEUED,
        created_by=created_by,
        related_object_type=related_type,
        related_object_id=related_id,
    )
    transaction.on_commit(partial(_deliver_email, log.pk, payload, template_name))
    return log
