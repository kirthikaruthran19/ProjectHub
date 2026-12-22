from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string


def send_admin_otp_email(user, otp):
    """
    Send email verification OTP to ProjectHub Admin.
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
        result = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return result == 1

    except Exception as error:
        print(f"ProjectHub email error: {error}")
        return False