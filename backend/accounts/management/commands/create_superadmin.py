from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.db import transaction


class Command(BaseCommand):
    help = "Create the initial ProjectHub Super Admin"

    def handle(self, *args, **options):

        User = get_user_model()

        if User.objects.filter(role="ADMIN").exists():
            raise CommandError("An Admin account already exists.")

        username = input("Enter Admin username: ").strip()
        email = input("Enter Admin email: ").strip()

        try:
            validate_email(email)
        except ValidationError:
            raise CommandError("Please enter a valid email address.")

        if User.objects.filter(username=username).exists():
            raise CommandError("Username already exists.")

        if User.objects.filter(email=email).exists():
            raise CommandError("Email already exists.")

        import getpass

        password = getpass.getpass("Enter Admin password: ")
        confirm_password = getpass.getpass("Confirm Admin password: ")

        if password != confirm_password:
            raise CommandError("Passwords do not match.")

        if len(password) < 12:
            raise CommandError("Password must contain at least 12 characters.")

        with transaction.atomic():
            User.objects.create_superuser(
                username=username,
                email=email,
                password=password,
                role="ADMIN",
                is_first_login=False,
            )

        self.stdout.write(
            self.style.SUCCESS("ProjectHub Super Admin created successfully!")
        )