from .models import Client, ClientActivity


def client_snapshot(client):
    """Capture client details for activity history."""

    return {
        "client_code": client.client_code,
        "company_name": client.company_name,
        "industry": client.industry,
        "website": client.website,
        "contact_person": client.contact_person,
        "email": client.email,
        "phone_number": client.phone_number,
        "alternate_phone": client.alternate_phone,
        "address": client.address,
        "city": client.city,
        "state": client.state,
        "country": client.country,
        "postal_code": client.postal_code,
        "status": client.status,
        "notes": client.notes,
    }


def log_client_activity(
    *,
    client,
    performed_by,
    action,
    description,
    old_value=None,
    new_value=None
):
    return ClientActivity.objects.create(
        client=client,
        performed_by=(
            performed_by
            if getattr(performed_by, "is_authenticated", False)
            else None
        ),
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )