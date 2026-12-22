import logging

from django.contrib.auth import authenticate, get_user_model

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import JSONParser, FormParser, MultiPartParser

from rest_framework_simplejwt.tokens import RefreshToken

from accounts.permissions import IsPasswordChanged

from .models import EmailOTP
from .otp_service import generate_otp, verify_otp
from .email_service import send_resend_email

from .serializers import (
    AdminLoginSerializer,
    OTPVerificationSerializer,
    ResendOTPSerializer,
    AdminProfileSerializer,
)


logger = logging.getLogger(__name__)

User = get_user_model()


# ==========================================================
# COMMON LOGIN OTP EMAIL - RESEND
# ==========================================================

def send_login_otp_email(user, otp):
    """
    Send login verification OTP using Resend.
    Used for Login OTP and Resend OTP.
    """

    subject = "ProjectHub - Email Verification Code"

    message = f"""
Hello {user.username},

Welcome to ProjectHub!

Your email verification code is:

{otp}

This OTP is valid for 5 minutes.

For security reasons, do not share this code with anyone.

If you did not request this verification,
please contact your organization administrator.

Regards,
ProjectHub Security Team
"""

    try:
        result = send_resend_email(
            recipient=user.email,
            subject=subject,
            text=message,
        )

        logger.info(
            "Login OTP email sent successfully to user ID %s",
            user.pk
        )

        return bool(result)

    except Exception:
        logger.exception(
            "Failed to send login OTP to user ID %s",
            user.pk
        )

        return False


# ==========================================================
# IDENTIFY USER BY USERNAME OR EMAIL
# ==========================================================

def get_login_user(identifier):

    identifier = identifier.strip()

    if "@" in identifier:
        return User.objects.filter(
            email__iexact=identifier
        ).first()

    return User.objects.filter(
        username__iexact=identifier
    ).first()


# ==========================================================
# COMMON LOGIN
# ADMIN / TEAM LEAD / PROJECT MANAGER /
# PROJECT LEAD / EMPLOYEE
# ==========================================================

class AdminLoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = AdminLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        identifier = serializer.validated_data["identifier"]
        password = serializer.validated_data["password"]

        # Find account
        user_record = get_login_user(identifier)

        if not user_record:
            return Response(
                {
                    "success": False,
                    "message": "Invalid username or password."
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Authenticate using Django username
        user = authenticate(
            request,
            username=user_record.username,
            password=password
        )

        if not user:
            return Response(
                {
                    "success": False,
                    "message": "Invalid username or password."
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Check account status
        if not user.is_active:
            return Response(
                {
                    "success": False,
                    "message": "Your account is inactive. Contact your administrator."
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Validate role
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
                    "message": "Your account does not have a valid ProjectHub role."
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Check registered email
        if not user.email:
            return Response(
                {
                    "success": False,
                    "message": "Your account does not have a registered email address."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Generate OTP
        otp = generate_otp(user)

        # Send OTP through Resend
        email_sent = send_login_otp_email(user, otp)

        if not email_sent:

            EmailOTP.objects.filter(
                user=user,
                is_used=False
            ).update(is_used=True)

            return Response(
                {
                    "success": False,
                    "message": "Unable to send verification email. Please try again."
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Successful password validation
        return Response(
            {
                "success": True,
                "message": "Verification OTP sent to your registered email.",

                "username": user.username,
                "email": user.email,
                "role": user.role,

                "otp_required": True,
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# COMMON OTP VERIFICATION
# ==========================================================

class AdminVerifyOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = OTPVerificationSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        username = serializer.validated_data["username"]
        otp = serializer.validated_data["otp"]

        user = User.objects.filter(
            username=username,
            is_active=True
        ).first()

        if not user:
            return Response(
                {
                    "success": False,
                    "message": "Invalid verification request."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify OTP
        is_valid, message = verify_otp(
            user,
            otp
        )

        if not is_valid:
            return Response(
                {
                    "success": False,
                    "message": message
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "success": True,
                "message": "Login successful.",

                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "email_verified": user.email_verified,
                    "is_first_login": user.is_first_login,
                },

                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                }
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# RESEND OTP
# ==========================================================

class AdminResendOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ResendOTPSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        username = serializer.validated_data["username"]

        user = User.objects.filter(
            username=username,
            is_active=True
        ).first()

        if not user:
            return Response(
                {
                    "success": False,
                    "message": "Unable to process OTP request."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.email:
            return Response(
                {
                    "success": False,
                    "message": "Email address is not configured."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Generate new OTP
        otp = generate_otp(user)

        # Send new OTP through Resend
        email_sent = send_login_otp_email(
            user,
            otp
        )

        if not email_sent:

            EmailOTP.objects.filter(
                user=user,
                is_used=False
            ).update(is_used=True)

            return Response(
                {
                    "success": False,
                    "message": "Unable to resend OTP."
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response(
            {
                "success": True,
                "message": "A new verification OTP has been sent."
            },
            status=status.HTTP_200_OK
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