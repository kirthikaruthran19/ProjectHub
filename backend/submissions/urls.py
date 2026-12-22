from rest_framework.routers import DefaultRouter

from .views import SubmissionViewSet


router = DefaultRouter()

router.register(
    r"",
    SubmissionViewSet,
    basename="submission",
)

urlpatterns = router.urls