from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import IntegrityError, transaction
from django.utils import timezone

from email_notifications.models import EmailLog
from email_notifications.services import send_projecthub_email
from tasks.models import Task, TaskReminderLog


ACTIVE_STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED"]


class Command(BaseCommand):
    help = "Send once-daily emails for tasks due tomorrow and tasks that are overdue."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="List eligible reminders without sending emails.")

    def handle(self, *args, **options):
        today = timezone.localdate()
        due_tomorrow = today + timedelta(days=1)
        dry_run = options["dry_run"]
        sent_or_queued = 0
        skipped = 0

        tasks = Task.objects.select_related("assigned_to__user", "project").filter(
            status__in=ACTIVE_STATUSES,
        ).filter(due_date__lte=due_tomorrow).order_by("due_date", "id")

        for task in tasks.iterator():
            if task.due_date == due_tomorrow:
                reminder_type = TaskReminderLog.ReminderType.DUE_TOMORROW
            elif task.due_date < today:
                reminder_type = TaskReminderLog.ReminderType.OVERDUE
            else:
                continue

            user = task.assigned_to.user
            recipient = (user.email or "").strip()
            if not recipient or not user.is_active or task.assigned_to.employment_status != "ACTIVE":
                skipped += 1
                continue

            if dry_run:
                self.stdout.write(f"Would send {reminder_type}: {task.task_code} -> {recipient}")
                sent_or_queued += 1
                continue

            try:
                with transaction.atomic():
                    reminder = TaskReminderLog.objects.create(
                        task=task,
                        reminder_type=reminder_type,
                        reminder_date=today,
                        recipient_email=recipient,
                    )
                    subject = (
                        f"Task due tomorrow: {task.task_code}"
                        if reminder_type == TaskReminderLog.ReminderType.DUE_TOMORROW
                        else f"Overdue task reminder: {task.task_code}"
                    )
                    heading = "Your task is due tomorrow" if reminder_type == TaskReminderLog.ReminderType.DUE_TOMORROW else "Your task is overdue"
                    message = (
                        f"This is a reminder that {task.task_code} – {task.title} "
                        f"for project {task.project.name} is due on {task.due_date:%d %b %Y}."
                        if reminder_type == TaskReminderLog.ReminderType.DUE_TOMORROW
                        else f"{task.task_code} – {task.title} for project {task.project.name} "
                             f"was due on {task.due_date:%d %b %Y} and is still marked {task.get_status_display()}. "
                             "Please update the task or contact your Team Leader."
                    )
                    send_projecthub_email(
                        recipient=recipient,
                        subject=subject,
                        event_type=EmailLog.EventType.TASK_REMINDER,
                        heading=heading,
                        message=message,
                        template_name="email_notifications/task_deadline_reminder.html",
                        context={
                            "first_name": user.first_name or user.username,
                            "task_code": task.task_code,
                            "task_title": task.title,
                            "project_name": task.project.name,
                            "due_date": task.due_date,
                            "task_status": task.get_status_display(),
                            "progress": task.progress,
                        },
                        related_object=task,
                    )
                sent_or_queued += 1
                self.stdout.write(self.style.SUCCESS(f"Queued {reminder_type} for {task.task_code} -> {recipient}"))
            except IntegrityError:
                skipped += 1
            except Exception as exc:
                skipped += 1
                self.stderr.write(self.style.ERROR(f"Could not queue reminder for {task.task_code}: {exc}"))

        self.stdout.write(self.style.SUCCESS(
            f"Finished. {'Eligible' if dry_run else 'Queued'}: {sent_or_queued}; skipped: {skipped}; date: {today}."
        ))
