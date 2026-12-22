from datetime import date

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from clients.models import Client
from projects.models import Project

User = get_user_model()


SAMPLE_CLIENTS = [
    {
        "client_code": "CLT-TEST-001",
        "company_name": "Aster Technologies Pvt Ltd",
        "industry": "Information Technology",
        "website": "https://astertech.example.test",
        "contact_person": "Ramesh Kumar",
        "email": "ramesh@astertech.example.test",
        "phone_number": "+919000001201",
        "alternate_phone": "+919000001202",
        "address": "No. 12, OMR, Perungudi",
        "city": "Chennai", "state": "Tamil Nadu", "postal_code": "600096",
        "notes": "Sample IT client for ProjectHub testing.",
    },
    {
        "client_code": "CLT-TEST-002",
        "company_name": "BluePeak Healthcare",
        "industry": "Healthcare",
        "website": "https://bluepeak.example.test",
        "contact_person": "Dr. Kavitha Raj",
        "email": "kavitha@bluepeak.example.test",
        "phone_number": "+919000001203",
        "alternate_phone": "",
        "address": "Anna Nagar",
        "city": "Chennai", "state": "Tamil Nadu", "postal_code": "600040",
        "notes": "Sample healthcare client.",
    },
    {
        "client_code": "CLT-TEST-003",
        "company_name": "GreenField Retail Solutions",
        "industry": "Retail and E-commerce",
        "website": "https://greenfield.example.test",
        "contact_person": "Sathish Balan",
        "email": "sathish@greenfield.example.test",
        "phone_number": "+919000001204",
        "alternate_phone": "",
        "address": "Gandhipuram",
        "city": "Coimbatore", "state": "Tamil Nadu", "postal_code": "641012",
        "notes": "Sample retail client.",
    },
    {
        "client_code": "CLT-TEST-004",
        "company_name": "Horizon Finance Group",
        "industry": "Banking and Finance",
        "website": "https://horizonfinance.example.test",
        "contact_person": "Meera Srinivasan",
        "email": "meera@horizonfinance.example.test",
        "phone_number": "+919000001205",
        "alternate_phone": "",
        "address": "KK Nagar",
        "city": "Madurai", "state": "Tamil Nadu", "postal_code": "625020",
        "notes": "Sample finance client.",
    },
    {
        "client_code": "CLT-TEST-005",
        "company_name": "NextGen Learning Academy",
        "industry": "Education",
        "website": "https://nextgenlearning.example.test",
        "contact_person": "Anitha Joseph",
        "email": "anitha@nextgenlearning.example.test",
        "phone_number": "+919000001206",
        "alternate_phone": "",
        "address": "GST Road, Tambaram",
        "city": "Chennai", "state": "Tamil Nadu", "postal_code": "600045",
        "notes": "Sample education client.",
    },
    {
        "client_code": "CLT-TEST-006",
        "company_name": "PrimeBuild Infrastructure",
        "industry": "Construction",
        "website": "https://primebuild.example.test",
        "contact_person": "Vijay Anand",
        "email": "vijay@primebuild.example.test",
        "phone_number": "+919000001207",
        "alternate_phone": "",
        "address": "Trichy Road",
        "city": "Salem", "state": "Tamil Nadu", "postal_code": "636004",
        "notes": "Sample construction client.",
    },
    {
        "client_code": "CLT-TEST-007",
        "company_name": "SwiftLogix Services",
        "industry": "Logistics",
        "website": "https://swiftlogix.example.test",
        "contact_person": "Hari Prasad",
        "email": "hari@swiftlogix.example.test",
        "phone_number": "+919000001208",
        "alternate_phone": "",
        "address": "Industrial Estate",
        "city": "Hosur", "state": "Tamil Nadu", "postal_code": "635109",
        "notes": "Sample logistics client.",
    },
    {
        "client_code": "CLT-TEST-008",
        "company_name": "Sunrise Foods and Beverages",
        "industry": "Food and Beverage",
        "website": "https://sunrisefoods.example.test",
        "contact_person": "Lakshmi Narayan",
        "email": "lakshmi@sunrisefoods.example.test",
        "phone_number": "+919000001209",
        "alternate_phone": "",
        "address": "Thillai Nagar",
        "city": "Tiruchirappalli", "state": "Tamil Nadu", "postal_code": "620018",
        "notes": "Sample food and beverage client.",
    },
]


SAMPLE_PROJECTS = [
    {
        "project_code": "PRJ-TEST-001",
        "project_name": "Corporate Website Redesign",
        "client_code": "CLT-TEST-001",
        "description": "Responsive corporate website redesign with CMS integration and enquiry management.",
        "start_date": date(2026, 12, 1), "end_date": date(2027, 3, 31),
        "budget": "450000.00", "priority": "HIGH", "status": "ACTIVE", "progress": 25,
    },
    {
        "project_code": "PRJ-TEST-002",
        "project_name": "Healthcare Appointment Portal",
        "client_code": "CLT-TEST-002",
        "description": "Patient appointment booking, doctor schedules and secure administration portal.",
        "start_date": date(2026, 11, 15), "end_date": date(2027, 4, 30),
        "budget": "780000.00", "priority": "CRITICAL", "status": "ACTIVE", "progress": 40,
    },
    {
        "project_code": "PRJ-TEST-003",
        "project_name": "Retail E-commerce Application",
        "client_code": "CLT-TEST-003",
        "description": "Online product catalogue, cart, checkout, order tracking and admin tools.",
        "start_date": date(2027, 1, 5), "end_date": date(2027, 6, 30),
        "budget": "1250000.00", "priority": "HIGH", "status": "PLANNING", "progress": 0,
    },
    {
        "project_code": "PRJ-TEST-004",
        "project_name": "Finance Customer Dashboard",
        "client_code": "CLT-TEST-004",
        "description": "Customer dashboard with account summaries, reports and role-based access.",
        "start_date": date(2026, 10, 1), "end_date": date(2027, 1, 31),
        "budget": "620000.00", "priority": "MEDIUM", "status": "ON_HOLD", "progress": 55,
    },
    {
        "project_code": "PRJ-TEST-005",
        "project_name": "Learning Management System",
        "client_code": "CLT-TEST-005",
        "description": "Course management, student enrolment, assessments and progress tracking.",
        "start_date": date(2026, 9, 1), "end_date": date(2026, 12, 5),
        "budget": "540000.00", "priority": "MEDIUM", "status": "COMPLETED", "progress": 100,
    },
    {
        "project_code": "PRJ-TEST-006",
        "project_name": "Construction Project Tracker",
        "client_code": "CLT-TEST-006",
        "description": "Project milestones, contractor updates, document storage and site reporting.",
        "start_date": date(2027, 2, 1), "end_date": date(2027, 8, 31),
        "budget": "890000.00", "priority": "HIGH", "status": "PLANNING", "progress": 0,
    },
    {
        "project_code": "PRJ-TEST-007",
        "project_name": "Logistics Fleet Management",
        "client_code": "CLT-TEST-007",
        "description": "Fleet records, delivery assignment, route status and operational reports.",
        "start_date": date(2026, 11, 1), "end_date": date(2027, 5, 31),
        "budget": "710000.00", "priority": "HIGH", "status": "ACTIVE", "progress": 15,
    },
    {
        "project_code": "PRJ-TEST-008",
        "project_name": "Food Inventory Management",
        "client_code": "CLT-TEST-008",
        "description": "Inventory, stock movement, supplier records and low-stock notifications.",
        "start_date": date(2026, 8, 1), "end_date": date(2026, 11, 30),
        "budget": "360000.00", "priority": "LOW", "status": "COMPLETED", "progress": 100,
    },
    {
        "project_code": "PRJ-TEST-009",
        "project_name": "Internal HR Self-Service Portal",
        "client_code": "CLT-TEST-001",
        "description": "Employee profile, leave requests, announcements and HR workflows.",
        "start_date": date(2027, 1, 10), "end_date": date(2027, 4, 15),
        "budget": "490000.00", "priority": "MEDIUM", "status": "PLANNING", "progress": 0,
    },
    {
        "project_code": "PRJ-TEST-010",
        "project_name": "Mobile Service Booking App",
        "client_code": "CLT-TEST-002",
        "description": "Mobile booking experience with service notifications and booking history.",
        "start_date": date(2026, 10, 15), "end_date": date(2027, 2, 28),
        "budget": "680000.00", "priority": "CRITICAL", "status": "ACTIVE", "progress": 65,
    },
]


class Command(BaseCommand):
    help = "Create duplicate-safe sample clients and projects for local testing."

    @transaction.atomic
    def handle(self, *args, **options):
        # Prefer the seeded Project Lead; otherwise use any active Project Lead.
        project_managers = list(
            User.objects.filter(role="PROJECT_MANAGER", is_active=True).order_by("id")
        )
        preferred_manager = next(
            (user for user in project_managers if user.username == "ph_test_pm"),
            None,
        )
        if preferred_manager:
            project_managers.remove(preferred_manager)
            project_managers.insert(0, preferred_manager)

        creator = User.objects.filter(is_superuser=True, is_active=True).first()
        if creator is None:
            creator = User.objects.filter(role="ADMIN", is_active=True).first()

        clients_by_code = {}
        clients_created = 0
        clients_skipped = 0

        for data in SAMPLE_CLIENTS:
            defaults = {**data, "status": "ACTIVE", "country": "India"}
            if creator:
                defaults["created_by"] = creator
            client, created = Client.objects.get_or_create(
                client_code=data["client_code"], defaults=defaults
            )
            clients_by_code[data["client_code"]] = client
            if created:
                clients_created += 1
                self.stdout.write(self.style.SUCCESS(
                    f"Created client {client.client_code}: {client.company_name}"
                ))
            else:
                clients_skipped += 1

        projects_created = 0
        projects_skipped = 0
        missing_client_codes = []

        for index, data in enumerate(SAMPLE_PROJECTS):
            client = clients_by_code.get(data["client_code"])
            if client is None:
                missing_client_codes.append(data["client_code"])
                continue

            manager = project_managers[index % len(project_managers)] if project_managers else None
            defaults = {
                "project_name": data["project_name"],
                "client": client,
                "description": data["description"],
                "project_manager": manager,
                "start_date": data["start_date"],
                "end_date": data["end_date"],
                "budget": data["budget"],
                "priority": data["priority"],
                "status": data["status"],
                "progress": data["progress"],
            }
            if creator:
                defaults["created_by"] = creator

            project, created = Project.objects.get_or_create(
                project_code=data["project_code"], defaults=defaults
            )
            if created:
                projects_created += 1
                self.stdout.write(self.style.SUCCESS(
                    f"Created project {project.project_code}: {project.project_name}"
                ))
            else:
                projects_skipped += 1

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("ProjectHub client/project seed completed."))
        self.stdout.write(f"Clients created: {clients_created}; existing skipped: {clients_skipped}")
        self.stdout.write(f"Projects created: {projects_created}; existing skipped: {projects_skipped}")
        self.stdout.write(f"Active Project Leads available: {len(project_managers)}")
        if not project_managers:
            self.stdout.write(self.style.WARNING(
                "No active PROJECT_MANAGER account found. Projects were created without a Project Lead."
            ))
        if missing_client_codes:
            self.stdout.write(self.style.WARNING(
                "Projects skipped because these clients were not available: "
                + ", ".join(sorted(set(missing_client_codes)))
            ))
        self.stdout.write(self.style.WARNING(
            "Sample data only. Run this command in a local/testing database, not production."
        ))
