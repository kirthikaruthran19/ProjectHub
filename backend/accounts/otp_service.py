import secrets

from datetime import timedelta

from django.contrib.auth.hashers import make_password, check_password
from django.db import transaction
from django.utils import timezone

from .models import EmailOTP


OTP_EXPIRY_MINUTES = 5
MAX_OTP_ATTEMPTS = 15


# ==========================================================
# GENERATE AND STORE OTP
# ==========================================================

@transaction.atomic
def generate_otp(user):

    # Invalidate previous unused OTPs
    EmailOTP.objects.filter(
        user=user,
        is_used=False
    ).update(is_used=True)

    # Generate secure six-digit OTP
    otp = f"{secrets.randbelow(900000) + 100000}"

    # Hash OTP before storing
    otp_hash = make_password(otp)

    expires_at = timezone.now() + timedelta(
        minutes=OTP_EXPIRY_MINUTES
    )

    EmailOTP.objects.create(
        user=user,
        otp_hash=otp_hash,
        expires_at=expires_at
    )

    return otp


# ==========================================================
# VERIFY OTP
# ==========================================================

@transaction.atomic
def verify_otp(user, entered_otp):

    otp_record = (
        EmailOTP.objects
        .select_for_update()
        .filter(
            user=user,
            is_used=False
        )
        .order_by("-created_at")
        .first()
    )

    if not otp_record:
        return False, "OTP not found. Please request a new OTP."

    if otp_record.is_expired:
        otp_record.is_used = True
        otp_record.save(update_fields=["is_used"])

        return False, "OTP expired. Please request a new OTP."

    if otp_record.attempts >= MAX_OTP_ATTEMPTS:
        otp_record.is_used = True
        otp_record.save(update_fields=["is_used"])

        return False, "Maximum OTP attempts exceeded."

    # Count every verification attempt
    otp_record.attempts += 1
    otp_record.save(update_fields=["attempts"])

    if not check_password(
        entered_otp,
        otp_record.otp_hash
    ):
        if otp_record.attempts >= MAX_OTP_ATTEMPTS:
            otp_record.is_used = True
            otp_record.save(update_fields=["is_used"])

            return False, "Maximum OTP attempts exceeded."

        remaining = MAX_OTP_ATTEMPTS - otp_record.attempts

        return False, (
            f"Invalid OTP. {remaining} attempts remaining."
        )

    # Mark OTP as used
    otp_record.is_used = True
    otp_record.verified_at = timezone.now()

    otp_record.save(
        update_fields=["is_used", "verified_at"]
    )

    # Mark user's email as verified
    user.email_verified = True
    user.save(update_fields=["email_verified"])

    return True, "Email verified successfully."