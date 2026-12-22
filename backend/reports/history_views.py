from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from .models import ReportExport
from .serializers import ReportExportSerializer
from .permissions import IsReportsAdmin


class ReportExportHistoryAPIView(ListAPIView):

    serializer_class = ReportExportSerializer
    permission_classes = [IsAuthenticated, IsReportsAdmin]

    def get_queryset(self):
        return ReportExport.objects.select_related(
            "generated_by"
        ).all()