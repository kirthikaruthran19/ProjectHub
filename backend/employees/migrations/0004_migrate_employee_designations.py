from django.db import migrations
from django.utils.text import slugify


def migrate_employee_designations(apps, schema_editor):

    Employee = apps.get_model("employees", "Employee")
    Designation = apps.get_model("designations", "Designation")

    db_alias = schema_editor.connection.alias

    employees = Employee.objects.using(db_alias).filter(
        designation_ref__isnull=True
    )

    for employee in employees.iterator():

        designation_name = (
            employee.designation or ""
        ).strip()

        if not designation_name:
            continue

        designation = Designation.objects.using(db_alias).filter(
            name__iexact=designation_name,
            department__isnull=True
        ).first()

        if designation is None:

            base_code = slugify(designation_name).upper()
            base_code = base_code[:22] or "DESIGNATION"

            code = base_code
            counter = 1

            while Designation.objects.using(db_alias).filter(
                code=code
            ).exists():

                suffix = f"-{counter}"
                code = f"{base_code[:30 - len(suffix)]}{suffix}"
                counter += 1

            designation = Designation.objects.using(db_alias).create(
                name=designation_name,
                code=code,
                department=None,
                status="ACTIVE"
            )

        employee.designation_ref_id = designation.pk

        employee.save(
            using=db_alias,
            update_fields=["designation_ref"]
        )


def reverse_migration(apps, schema_editor):
    Employee = apps.get_model("employees", "Employee")

    db_alias = schema_editor.connection.alias

    Employee.objects.using(db_alias).update(
        designation_ref=None
    )


class Migration(migrations.Migration):

    dependencies = [
        ("employees", "0003_employee_designation_ref"),
        ("designations", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            migrate_employee_designations,
            reverse_migration
        ),
    ]