from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import EmployeeViewSet, EmployeeSelfProfileAPIView

router = DefaultRouter()

router.register(
    r"",
    EmployeeViewSet,
    basename="employee"
)

urlpatterns = [
    path("me/", EmployeeSelfProfileAPIView.as_view(), name="employee-self-profile"),
    path("", include(router.urls)),
]