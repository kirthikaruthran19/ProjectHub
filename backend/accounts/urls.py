from django.urls import path

from .views import (
    AdminLoginView,
    AdminVerifyOTPView,
    AdminResendOTPView,
    AdminProfileView,
)

from .password_reset_views import (
    ForgotPasswordView,
    VerifyResetOTPView,
    ResetPasswordView,
)


urlpatterns = [

    # Authentication
    path("login/", AdminLoginView.as_view(), name="login"),

    path(
        "verify-otp/",
        AdminVerifyOTPView.as_view(),
        name="verify-otp"
    ),

    path(
        "resend-otp/",
        AdminResendOTPView.as_view(),
        name="resend-otp"
    ),

    path(
        "profile/",
        AdminProfileView.as_view(),
        name="profile"
    ),

    # Password Recovery
    path(
        "forgot-password/",
        ForgotPasswordView.as_view(),
        name="forgot-password"
    ),

    path(
        "verify-reset-otp/",
        VerifyResetOTPView.as_view(),
        name="verify-reset-otp"
    ),

    path(
        "reset-password/",
        ResetPasswordView.as_view(),
        name="reset-password"
    ),

]