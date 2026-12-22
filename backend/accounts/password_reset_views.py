import logging
import secrets

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password, check_password
from django.db import transaction
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PasswordResetOTP
from .password_reset_serializers import (
    ForgotPasswordSerializer,
    VerifyResetOTPSerializer,
    ResetPasswordSerializer,
)

from .email_service import send_resend_email


logger = logging.getLogger(__name__)

User = get_user_model()

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_COOLDOWN_SECONDS = 60
RESET_TOKEN_EXPIRY_MINUTES = 10


# ==========================================================
# HELPER: FIND USER BY USERNAME OR EMAIL
# ==========================================================

def get_user_by_identifier(identifier):

    identifier = identifier.strip()

    user = User.objects.filter(
        email__iexact=identifier,
        is_active=True
    ).first()

    if user:
        return user

    return User.objects.filter(
        username__iexact=identifier,
        is_active=True
    ).first()


# ==========================================================
# HELPER: SEND PASSWORD RESET EMAIL USING RESEND
# ==========================================================

def send_password_reset_email(user, otp):

    subject = "ProjectHub - Password Reset OTP"

    message = f"""
Hello {user.first_name or user.username},

We received a request to reset your ProjectHub password.

Your password reset OTP is:

{otp}

This OTP is valid for {OTP_EXPIRY_MINUTES} minutes.

If you did not request a password reset, please ignore this email.

Regards,
ProjectHub Team
"""

    result = send_resend_email(
        recipient=user.email,
        subject=subject,
        text=message,
    )

    logger.info(
        "Password reset OTP email sent successfully to user ID %s",
        user.pk
    )

    return result


# ==========================================================
# API 1: FORGOT PASSWORD
# ==========================================================

class ForgotPasswordView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ForgotPasswordSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "message": "Please enter a valid username or email.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        identifier = serializer.validated_data["identifier"]

        user = get_user_by_identifier(identifier)

        # Generic response prevents revealing whether an account exists.
        generic_response = {
            "success": True,
            "message": (
                "If an account exists, a password reset OTP "
                "will be sent to its registered email address."
            )
        }

        if not user:
            return Response(
                generic_response,
                status=status.HTTP_200_OK
            )

        now = timezone.now()

        latest_otp = PasswordResetOTP.objects.filter(
            user=user,
            is_used=False
        ).order_by("-created_at").first()

        # Resend cooldown
        if latest_otp:

            elapsed = (now - latest_otp.created_at).total_seconds()

            if elapsed < OTP_RESEND_COOLDOWN_SECONDS:
                return Response(
                    generic_response,
                    status=status.HTTP_200_OK
                )

        # Generate six-digit OTP
        otp = f"{secrets.randbelow(900000) + 100000}"

        # Invalidate previous reset requests
        PasswordResetOTP.objects.filter(
            user=user,
            is_used=False
        ).update(is_used=True)

        # Save hashed OTP
        PasswordResetOTP.objects.create(
            user=user,
            otp_hash=make_password(otp),
            expires_at=now + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            )
        )

        try:

            send_password_reset_email(user, otp)

        except Exception:

            logger.exception(
                "Failed to send password reset email for user ID %s",
                user.pk
            )

        return Response(
            generic_response,
            status=status.HTTP_200_OK
        )


# ==========================================================
# API 2: VERIFY PASSWORD RESET OTP
# ==========================================================

class VerifyResetOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = VerifyResetOTPSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "message": "Invalid verification details.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        identifier = serializer.validated_data["identifier"]
        entered_otp = serializer.validated_data["otp"]

        user = get_user_by_identifier(identifier)

        if not user:
            return Response(
                {
                    "success": False,
                    "message": "Invalid or expired OTP."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            otp_record = PasswordResetOTP.objects.select_for_update().filter(
                user=user,
                is_used=False
            ).order_by("-created_at").first()

            if not otp_record:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid or expired OTP."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if otp_record.is_expired:

                otp_record.is_used = True
                otp_record.save(update_fields=["is_used"])

                return Response(
                    {
                        "success": False,
                        "message": "OTP expired. Please request a new OTP."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if otp_record.attempts >= OTP_MAX_ATTEMPTS:

                otp_record.is_used = True
                otp_record.save(update_fields=["is_used"])

                return Response(
                    {
                        "success": False,
                        "message": "Maximum OTP attempts exceeded."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            otp_record.attempts += 1

            if not check_password(
                entered_otp,
                otp_record.otp_hash
            ):

                if otp_record.attempts >= OTP_MAX_ATTEMPTS:

                    otp_record.is_used = True

                    otp_record.save(
                        update_fields=["attempts", "is_used"]
                    )

                    return Response(
                        {
                            "success": False,
                            "message": "Maximum OTP attempts exceeded."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                otp_record.save(update_fields=["attempts"])

                remaining = OTP_MAX_ATTEMPTS - otp_record.attempts

                return Response(
                    {
                        "success": False,
                        "message": "Incorrect OTP.",
                        "remaining_attempts": remaining,
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Generate a secure one-time reset token
            reset_token = secrets.token_urlsafe(32)

            otp_record.otp_verified_at = timezone.now()

            otp_record.reset_token_hash = make_password(reset_token)

            otp_record.reset_token_expires_at = (
                timezone.now()
                + timedelta(minutes=RESET_TOKEN_EXPIRY_MINUTES)
            )

            otp_record.save(
                update_fields=[
                    "attempts",
                    "otp_verified_at",
                    "reset_token_hash",
                    "reset_token_expires_at",
                ]
            )

        return Response(
            {
                "success": True,
                "message": "OTP verified successfully.",
                "reset_token": reset_token,
                "token_expires_in_minutes": RESET_TOKEN_EXPIRY_MINUTES,
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# API 3: RESET PASSWORD
# ==========================================================

class ResetPasswordView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ResetPasswordSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "message": "Please correct the submitted details.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        identifier = serializer.validated_data["identifier"]
        reset_token = serializer.validated_data["reset_token"]
        new_password = serializer.validated_data["new_password"]

        user = get_user_by_identifier(identifier)

        if not user:
            return Response(
                {
                    "success": False,
                    "message": "Invalid or expired reset request."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            reset_record = PasswordResetOTP.objects.select_for_update().filter(
                user=user,
                is_used=False,
                otp_verified_at__isnull=False,
                reset_token_expires_at__gt=timezone.now()
            ).order_by("-created_at").first()

            if not reset_record:
                return Response(
                    {
                        "success": False,
                        "message": "Reset token expired. Please verify a new OTP."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not check_password(
                reset_token,
                reset_record.reset_token_hash
            ):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid reset token."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Update password securely
            user.set_password(new_password)
            user.is_first_login = False

            user.save(
                update_fields=[
                    "password",
                    "is_first_login",
                ]
            )

            # Invalidate the reset token
            reset_record.is_used = True
            reset_record.reset_token_hash = ""

            reset_record.save(
                update_fields=[
                    "is_used",
                    "reset_token_hash",
                ]
            )

            # Invalidate other outstanding reset requests
            PasswordResetOTP.objects.filter(
                user=user,
                is_used=False
            ).exclude(
                pk=reset_record.pk
            ).update(is_used=True)

        return Response(
            {
                "success": True,
                "message": "Your password has been reset successfully. Please log in with your new password."
            },
            status=status.HTTP_200_OK
        )