from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(
            name="EmailLog",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("recipient", models.EmailField(db_index=True, max_length=254)),
                ("subject", models.CharField(max_length=255)),
                ("event_type", models.CharField(choices=[("TEST", "Test email"), ("WELCOME", "Welcome"), ("PROJECT_ASSIGNED", "Project assigned"), ("TASK_ASSIGNED", "Task assigned"), ("TASK_REMINDER", "Task reminder"), ("SUBMISSION", "Submission update"), ("APPROVAL", "Approval update"), ("GENERAL", "General notification")], db_index=True, default="GENERAL", max_length=32)),
                ("status", models.CharField(choices=[("QUEUED", "Queued"), ("SENT", "Sent"), ("FAILED", "Failed")], db_index=True, default="QUEUED", max_length=12)),
                ("attempts", models.PositiveSmallIntegerField(default=0)),
                ("error_message", models.TextField(blank=True)),
                ("provider_message_id", models.CharField(blank=True, max_length=255)),
                ("related_object_type", models.CharField(blank=True, max_length=80)),
                ("related_object_id", models.CharField(blank=True, max_length=80)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("sent_at", models.DateTimeField(blank=True, null=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("created_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="projecthub_email_logs", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.AddIndex(
            model_name="emaillog",
            index=models.Index(fields=["status", "created_at"], name="email_notif_status_2a6a0e_idx"),
        ),
    ]
