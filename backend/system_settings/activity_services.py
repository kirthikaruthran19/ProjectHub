from .models import SettingsActivity


def log_settings_activity(
    performed_by,
    section,
    old_value,
    new_value,
):
    """
    Record changes made to ProjectHub system settings.
    """

    changed_fields = []

    for field, new_data in new_value.items():
        old_data = old_value.get(field)

        if old_data != new_data:
            changed_fields.append(field)

    if not changed_fields:
        return None

    description = (
        f"Updated {section.lower()} settings. "
        f"Changed fields: {', '.join(changed_fields)}."
    )

    return SettingsActivity.objects.create(
        performed_by=performed_by,
        section=section,
        action="UPDATED",
        description=description,
        old_value={
            field: old_value.get(field)
            for field in changed_fields
        },
        new_value={
            field: new_value.get(field)
            for field in changed_fields
        },
    )