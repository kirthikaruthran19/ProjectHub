from django.contrib.auth import authenticate, get_user_model

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import JSONParser, FormParser, MultiPartParser

from rest_framework_simplejwt.tokens import RefreshToken

from accounts.permissions import IsPasswordChanged


from .serializers import (
    AdminLoginSerializer,
    AdminProfileSerializer,
)


User = get_user_model()


# ==========================================================
# COMMON PASSWORD LOGIN - ALL PROJECTHUB ROLES
# ==========================================================

def get_login_user(identifier):
    identifier = identifier.strip()

    if "@" in identifier:
        return User.objects.filter(email__iexact=identifier).first()

    return User.objects.filter(username__iexact=identifier).first()


class AdminLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = AdminLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        identifier = serializer.validated_data["identifier"]
        password = serializer.validated_data["password"]

        user_record = get_login_user(identifier)
        if not user_record:
            return Response(
                {"success": False, "message": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user = authenticate(
            request,
            username=user_record.username,
            password=password,
        )

        if not user:
            return Response(
                {"success": False, "message": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {
                    "success": False,
                    "message": "Your account is inactive. Contact your administrator.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        allowed_roles = [
            User.Role.ADMIN,
            User.Role.TEAM_LEAD,
            User.Role.PROJECT_MANAGER,
            User.Role.PROJECT_LEAD,
            User.Role.EMPLOYEE,
        ]
        if user.role not in allowed_roles:
            return Response(
                {
                    "success": False,
                    "message": "Your account does not have a valid ProjectHub role.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        profile_image = ""
        if getattr(user, "profile_image", None):
            try:
                profile_image = request.build_absolute_uri(user.profile_image.url)
            except (ValueError, AttributeError):
                profile_image = ""

        user_data = {
            "id": user.pk,
            "username": user.username,
            "email": user.email or "",
            "first_name": user.first_name or "",
            "last_name": user.last_name or "",
            "full_name": " ".join(
                part for part in [user.first_name, user.last_name] if part
            ).strip() or user.username,
            "profile_image": profile_image,
            "profile_image_url": profile_image,
            "avatar_url": profile_image,
            "role": user.role,
            "email_verified": getattr(user, "email_verified", False),
            "is_first_login": getattr(user, "is_first_login", False),
        }

        return Response(
            {
                "success": True,
                "message": "Login successful.",
                "user": user_data,
                "username": user.username,
                "email": user.email or "",
                "role": user.role,
                "is_first_login": user_data["is_first_login"],
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                },
            },
            status=status.HTTP_200_OK,
        )


# ==========================================================
# ADMIN PROFILE
# ==========================================================

class AdminProfileView(APIView):

    permission_classes = [IsAuthenticated, IsPasswordChanged]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def has_admin_access(self, user):

        return (
            user.role == User.Role.ADMIN
            and user.is_superuser
        )

    def get(self, request):

        if not self.has_admin_access(request.user):
            return Response(
                {
                    "success": False,
                    "message": "Admin access denied."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = AdminProfileSerializer(
            request.user,
            context={"request": request},
        )

        return Response(
            {
                "success": True,
                "profile": serializer.data
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):

        if not self.has_admin_access(request.user):
            return Response(
                {
                    "success": False,
                    "message": "Admin access denied."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = AdminProfileSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(
            {
                "success": True,
                "message": "Profile updated successfully.",
                "profile": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def put(self, request):

        return self.patch(request)