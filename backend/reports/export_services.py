import csv
import io

from django.http import HttpResponse
from django.utils import timezone

from openpyxl import Workbook
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.lib.styles import getSampleStyleSheet

from projects.models import Project
from teams.models import Team
from employees.models import Employee
from tasks.models import Task
from submissions.models import Submission
from workflows.models import ProjectWorkflow


def get_report_data(report_type, start_date=None, end_date=None):

    querysets = {
        "PROJECT": Project.objects.all(),
        "TEAM": Team.objects.all(),
        "EMPLOYEE": Employee.objects.select_related("user"),
        "TASK": Task.objects.all(),
        "SUBMISSION": Submission.objects.all(),
        "WORKFLOW": ProjectWorkflow.objects.all(),
    }

    queryset = querysets.get(report_type)

    if queryset is None:
        raise ValueError("Unsupported report type.")

    if start_date and hasattr(queryset.model, "created_at"):
        queryset = queryset.filter(created_at__date__gte=start_date)

    if end_date and hasattr(queryset.model, "created_at"):
        queryset = queryset.filter(created_at__date__lte=end_date)

    if report_type == "PROJECT":
        headers = [
            "Project Code",
            "Project Name",
            "Status",
            "Progress",
            "Start Date",
            "End Date",
        ]

        rows = [
            [
                item.project_code,
                item.project_name,
                item.status,
                item.progress,
                str(item.start_date or ""),
                str(item.end_date or ""),
            ]
            for item in queryset
        ]

    elif report_type == "TEAM":
        headers = [
            "Team Code",
            "Team Name",
            "Department",
            "Status",
        ]

        rows = [
            [
                item.team_code,
                item.team_name,
                item.department.name if item.department else "",
                item.status,
            ]
            for item in queryset.select_related("department")
        ]

    elif report_type == "EMPLOYEE":
        headers = [
            "Employee Code",
            "Employee Name",
            "Email",
            "Status",
        ]

        rows = [
            [
                item.employee_code,
                item.user.get_full_name() or item.user.username,
                item.user.email,
                item.status,
            ]
            for item in queryset
        ]

    elif report_type == "TASK":
        headers = [
            "Task Code",
            "Title",
            "Status",
            "Priority",
            "Progress",
            "Due Date",
        ]

        rows = [
            [
                item.task_code,
                item.title,
                item.status,
                item.priority,
                item.progress,
                str(item.due_date or ""),
            ]
            for item in queryset
        ]

    elif report_type == "SUBMISSION":
        headers = [
            "ID",
            "Title",
            "Task",
            "Status",
            "Submitted At",
        ]

        rows = [
            [
                item.id,
                item.submission_title,
                item.task.task_code,
                item.status,
                str(item.submitted_at or ""),
            ]
            for item in queryset.select_related("task")
        ]

    else:
        headers = [
            "ID",
            "Workflow Title",
            "Project",
            "Status",
            "Start Date",
            "Target End Date",
        ]

        rows = [
            [
                item.id,
                item.title,
                item.project.project_name,
                item.status,
                str(item.start_date or ""),
                str(item.target_end_date or ""),
            ]
            for item in queryset.select_related("project")
        ]

    return headers, rows


def generate_csv(headers, rows):

    output = io.StringIO()

    writer = csv.writer(output)
    writer.writerow(headers)
    writer.writerows(rows)

    response = HttpResponse(
        output.getvalue(),
        content_type="text/csv; charset=utf-8"
    )

    response["Content-Disposition"] = (
        'attachment; filename="projecthub_report.csv"'
    )

    return response


def generate_excel(headers, rows):

    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "ProjectHub Report"

    worksheet.append(headers)

    for row in rows:
        worksheet.append(row)

    for column in worksheet.columns:
        max_length = max(
            len(str(cell.value or ""))
            for cell in column
        )

        worksheet.column_dimensions[
            column[0].column_letter
        ].width = min(max_length + 3, 40)

    output = io.BytesIO()
    workbook.save(output)
    output.seek(0)

    response = HttpResponse(
        output.getvalue(),
        content_type=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        )
    )

    response["Content-Disposition"] = (
        'attachment; filename="projecthub_report.xlsx"'
    )

    return response


def generate_pdf(headers, rows, report_type):

    output = io.BytesIO()

    document = SimpleDocTemplate(
        output,
        pagesize=landscape(A4),
        rightMargin=25,
        leftMargin=25,
        topMargin=30,
        bottomMargin=30,
    )

    styles = getSampleStyleSheet()

    elements = [
        Paragraph(
            f"ProjectHub - {report_type.title()} Report",
            styles["Title"]
        ),
        Spacer(1, 15),
    ]

    table_data = [headers] + rows

    table = Table(
        table_data,
        repeatRows=1,
    )

    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
                colors.white,
                colors.HexColor("#EFF6FF"),
            ]),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ])
    )

    elements.append(table)

    document.build(elements)
    output.seek(0)

    response = HttpResponse(
        output.getvalue(),
        content_type="application/pdf"
    )

    response["Content-Disposition"] = (
        'attachment; filename="projecthub_report.pdf"'
    )

    return response