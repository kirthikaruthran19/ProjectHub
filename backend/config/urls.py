"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views.
"""

from django.contrib import admin
from django.urls import path, include

from django.conf import settings
from django.conf.urls.static import static


urlpatterns = [

    # ==================================================
    # DJANGO ADMIN
    # ==================================================

    path(
        "admin/",
        admin.site.urls
    ),

    # ==================================================
    # AUTHENTICATION APIs
    # ==================================================

    path(
        "api/auth/",
        include("accounts.urls")
    ),

    # ==================================================
    # EMPLOYEE MANAGEMENT APIs
    # ==================================================

    path(
        "api/employees/",
        include("employees.urls")
    ),

    # ==================================================
    # DEPARTMENT MANAGEMENT APIs
    # ==================================================

    path(
        "api/departments/",
        include("departments.urls")
    ),

    # ==================================================
    # DESIGNATION MANAGEMENT APIs
    # ==================================================

    path(
        "api/designations/",
        include("designations.urls")
    ),

    # ==================================================
    # CLIENT MANAGEMENT APIs
    # ==================================================

    path(
        "api/clients/",
        include("clients.urls")
    ),

    # ==================================================
    # PROJECT MANAGEMENT APIs
    # ==================================================

    path(
        "api/projects/",
        include("projects.urls")
    ),

    # ==================================================
    # TEAM MANAGEMENT APIs
    # ==================================================

    path(
        "api/teams/",
        include("teams.urls")
    ),

    # ==================================================
    # TASK MANAGEMENT APIs
    # ==================================================

    path(
        "api/tasks/",
        include("tasks.urls")
    ),

    # Workflow Management
    path("api/workflows/", include("workflows.urls")),
    path(
    "api/submissions/",
    include("submissions.urls"),
),
path(
    "api/reports/",
    include("reports.urls")
),
path(
    "api/notifications/",
    include("notifications.urls")
),
path(
    "api/settings/",
    include("system_settings.urls")
),
path("api/chat/", include("chat.urls")),
path("api/timesheets/", include("timesheets.urls")),
path("api/email/", include("email_notifications.urls")),
path(
    "api/team-lead/",
    include("team_leader_dashboard.urls")
),

]


# ======================================================
# MEDIA FILE CONFIGURATION (DEVELOPMENT ONLY)
# ======================================================

if settings.DEBUG:

    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )