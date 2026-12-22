from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("employees", "0004_migrate_employee_designations"),
    ]

    operations = [

        # Preserve the old text field temporarily.
        migrations.RenameField(
            model_name="employee",
            old_name="designation",
            new_name="designation_legacy",
        ),

        # Promote the migrated foreign key to designation.
        migrations.RenameField(
            model_name="employee",
            old_name="designation_ref",
            new_name="designation",
        ),

        # Remove the old text field after successful mapping.
        migrations.RemoveField(
            model_name="employee",
            name="designation_legacy",
        ),
    ]