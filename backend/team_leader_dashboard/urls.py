from django.urls import path

from .views import TeamLeaderDashboardAPIView

urlpatterns = [
    path("dashboard/", TeamLeaderDashboardAPIView.as_view(), name="team-leader-dashboard"),
]
