from rest_framework.routers import DefaultRouter

from .views import DesignationViewSet


router = DefaultRouter()

router.register(
    r"",
    DesignationViewSet,
    basename="designation"
)

urlpatterns = router.urls