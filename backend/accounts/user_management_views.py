import secrets
import string

from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsAdminUser
from .user_management_serializers import (
    AdminCreateUserSerializer,
    FirstLoginPasswordChangeSerializer,
)

User = get_user_model()


def generate_temporary_password(length=16):
    # Ensure a mix of character classes while avoiding ambiguous characters.
    alphabet = string.ascii_letters + string.digits + "!@#$%*-_"
    while True:
        password = "".join(secrets.choice(alphabet) for _ in range(length))
        if (any(c.islower() for c in password)
                and any(c.isupper() for c in password)
                and any(c.isdigit() for c in password)
                and any(c in "!@#$%*-_" for c in password)):
            return password


class AdminCreateUserView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request):
        serializer = AdminCreateUserSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        temporary_password = generate_temporary_password()
        user = serializer.save(
            is_active=True,
            is_staff=False,
            is_superuser=False,
            is_first_login=True,
            email_verified=False,
        )
        user.set_password(temporary_password)
        user.save(update_fields=["password"])

        return Response(
            {
                "success": True,
                "message": "User created. Share this temporary password securely; it is shown only once.",
                "temporary_password": temporary_password,
                "user": {
                    "id": user.pk,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "is_first_login": user.is_first_login,
                    "email_verified": user.email_verified,
                },
            },
            status=status.HTTP_201_CREATED,
        )


class FirstLoginPasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not request.user.is_active:
            return Response(
                {"success": False, "message": "This account is inactive."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not request.user.is_first_login:
            return Response(
                {"success": False, "message": "Initial password change is not required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = FirstLoginPasswordChangeSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data["new_password"])
        request.user.is_first_login = False
        request.user.save(update_fields=["password", "is_first_login", "updated_at"])

        return Response(
            {
                "success": True,
                "message": "Password changed successfully.",
                "is_first_login": False,
            },
            status=status.HTTP_200_OK,
        )
