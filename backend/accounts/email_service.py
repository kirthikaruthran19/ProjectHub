import resend
from django.conf import settings


def send_resend_email(*, recipient, subject, text=None, html=None):
    """
    Centralized email delivery through Resend.
    """

    api_key = getattr(settings, "RESEND_API_KEY", "")
    from_email = getattr(settings, "RESEND_FROM_EMAIL", "")

    if not api_key:
        raise RuntimeError("RESEND_API_KEY is not configured.")

    if not from_email:
        raise RuntimeError("RESEND_FROM_EMAIL is not configured.")

    if not text and not html:
        raise ValueError("Email must contain text or HTML content.")

    resend.api_key = api_key

    payload = {
        "from": from_email,
        "to": [recipient],
        "subject": subject,
    }

    if text:
        payload["text"] = text

    if html:
        payload["html"] = html

    return resend.Emails.send(payload)


def send_admin_otp_email(user, otp):
    """
    Send email verification OTP to ProjectHub Admin using Resend.
    """

    subject = "ProjectHub - Email Verification Code"

    message = f"""
Hello {user.username},

Welcome to ProjectHub!

Your email verification code is:

{otp}

This OTP is valid for 5 minutes.

For security reasons, do not share this code with anyone.

If you did not request this verification, please contact your administrator.

Regards,
ProjectHub Security Team
"""

    try:
        result = send_resend_email(
            recipient=user.email,
            subject=subject,
            text=message,
        )

        print(f"ProjectHub admin OTP email sent successfully: {result}")

        return True

    except Exception as error:
        print(f"ProjectHub Resend email error: {error}")
        return False