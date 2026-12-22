from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("tasks", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="TaskReminderLog",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "reminder_type",
                    models.CharField(
                        choices=[
                            ("DUE_TOMORROW", "Due tomorrow"),
                            ("OVERDUE", "Overdue"),
                        ],
                        max_length=20,
                    ),
                ),
                (
                    "reminder_date",
                    models.DateField(),
                ),
                (
                    "recipient_email",
                    models.EmailField(max_length=254),
                ),
                (
                    "created_at",
                    models.DateTimeField(auto_now_add=True),
                ),
                (
                    "task",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="reminder_logs",
                        to="tasks.task",
                    ),
                ),
            ],
            options={
                "db_table": "task_reminder_logs",
                "ordering": ["-created_at"],
            },
        ),

        migrations.AddConstraint(
            model_name="taskreminderlog",
            constraint=models.UniqueConstraint(
                fields=("task", "reminder_type", "reminder_date"),
                name="uniq_task_reminder_per_day",
            ),
        ),

        migrations.AddIndex(
            model_name="taskreminderlog",
            index=models.Index(
                fields=["reminder_type", "reminder_date"],
                name="tsk_rem_type_date_idx",
            ),
        ),
    ]