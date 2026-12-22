from datetime import date

from django.core.files.base import ContentFile
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import ReportExport
from .permissions import IsReportsAdmin
from .export_services import (
    get_report_data,
    generate_csv,
    generate_excel,
    generate_pdf,
)


class ReportExportAPIView(APIView):

    permission_classes = [IsReportsAdmin]

    def post(self, request):

        report_type = request.data.get("report_type", "").upper()
        export_format = request.data.get("export_format", "").upper()

        allowed_types = [
            "PROJECT",
            "TEAM",
            "EMPLOYEE",
            "TASK",
            "SUBMISSION",
            "WORKFLOW",
        ]

        if report_type not in allowed_types:
            return Response(
                {"error": "Invalid report type."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if export_format not in ["PDF", "EXCEL", "CSV"]:
            return Response(
                {"error": "Invalid export format."},
                status=status.HTTP_400_BAD_REQUEST
            )

        start_date = request.data.get("start_date")
        end_date = request.data.get("end_date")

        try:
            start_date = date.fromisoformat(start_date) if start_date else None
            end_date = date.fromisoformat(end_date) if end_date else None

            if start_date and end_date and end_date < start_date:
                raise ValueError("End date cannot be before start date.")

        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid date range."},
                status=status.HTTP_400_BAD_REQUEST
            )

        report = ReportExport.objects.create(
            generated_by=request.user,
            report_type=report_type,
            export_format=export_format,
            start_date=start_date,
            end_date=end_date,
            status="PENDING",
        )

        try:
            headers, rows = get_report_data(
                report_type,
                start_date,
                end_date
            )

            if export_format == "CSV":
                response = generate_csv(headers, rows)
                file_extension = "csv"

            elif export_format == "EXCEL":
                response = generate_excel(headers, rows)
                file_extension = "xlsx"

            else:
                response = generate_pdf(
                    headers,
                    rows,
                    report_type
                )
                file_extension = "pdf"

            report.file.save(
                f"report_{report.id}.{file_extension}",
                ContentFile(response.content),
                save=False
            )

            report.status = "COMPLETED"
            report.completed_at = timezone.now()
            report.save()

            response["Content-Disposition"] = (
                f'attachment; filename="projecthub_{report_type.lower()}.'
                f'{file_extension}"'
            )

            return response

        except Exception as exc:

            report.status = "FAILED"
            report.error_message = str(exc)
            report.completed_at = timezone.now()
            report.save()

            return Response(
                {"error": "Report generation failed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )