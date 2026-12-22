from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    WorkflowTemplateViewSet,
    WorkflowStageViewSet,
    ProjectWorkflowViewSet,
)

from .approval_views import WorkflowApprovalViewSet


router = DefaultRouter()

# Workflow Templates
router.register(
    r"templates",
    WorkflowTemplateViewSet,
    basename="workflow-template"
)

# Workflow Stages
router.register(
    r"stages",
    WorkflowStageViewSet,
    basename="workflow-stage"
)

# Workflow Approvals
router.register(
    r"approvals",
    WorkflowApprovalViewSet,
    basename="workflow-approval"
)

# Project Workflows
router.register(
    r"",
    ProjectWorkflowViewSet,
    basename="project-workflow"
)


urlpatterns = [
    path("", include(router.urls)),
]