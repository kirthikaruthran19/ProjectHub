from django.urls import path

# Authentication Views
from .views import (
    AdminLoginView,
    AdminVerifyOTPView,
    AdminResendOTPView,
    AdminProfileView,
)

# Password Recovery Views
from .password_reset_views import (
    ForgotPasswordView,
    VerifyResetOTPView,
    ResetPasswordView,
)

# Admin User Management Views
from .user_management_views import (
    AdminCreateUserView,
    FirstLoginPasswordChangeView,
)


urlpatterns = [

    # ==========================================
    # AUTHENTICATION
    # ==========================================

    path(
        "login/",
        AdminLoginView.as_view(),
        name="login",
    ),

    path(
        "verify-otp/",
        AdminVerifyOTPView.as_view(),
        name="verify-otp",
    ),

    path(
        "resend-otp/",
        AdminResendOTPView.as_view(),
        name="resend-otp",
    ),

    path(
        "profile/",
        AdminProfileView.as_view(),
        name="profile",
    ),

    # ==========================================
    # PASSWORD RECOVERY
    # ==========================================

    path(
        "forgot-password/",
        ForgotPasswordView.as_view(),
        name="forgot-password",
    ),

    path(
        "verify-reset-otp/",
        VerifyResetOTPView.as_view(),
        name="verify-reset-otp",
    ),

    path(
        "reset-password/",
        ResetPasswordView.as_view(),
        name="reset-password",
    ),

    # ==========================================
    # ADMIN USER MANAGEMENT
    # ==========================================

    path(
        "users/create/",
        AdminCreateUserView.as_view(),
        name="admin-create-user",
    ),

    # ==========================================
    # FIRST LOGIN PASSWORD CHANGE
    # ==========================================

    path(
        "change-initial-password/",
        FirstLoginPasswordChangeView.as_view(),
        name="change-initial-password",
    ),

]