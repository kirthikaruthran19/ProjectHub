from django.urls import path

from .views import (
    DashboardSummaryAPIView,
    ProjectPerformanceAPIView,
    TeamPerformanceAPIView,
    EmployeePerformanceAPIView,
    SubmissionAnalyticsAPIView,
)

from .export_views import ReportExportAPIView
from .history_views import ReportExportHistoryAPIView


urlpatterns = [
    path("dashboard/", DashboardSummaryAPIView.as_view()),
    path("projects/", ProjectPerformanceAPIView.as_view()),
    path("teams/", TeamPerformanceAPIView.as_view()),
    path("employees/", EmployeePerformanceAPIView.as_view()),
    path("submissions/", SubmissionAnalyticsAPIView.as_view()),

    path("export/", ReportExportAPIView.as_view()),
    path("export-history/", ReportExportHistoryAPIView.as_view()),
]