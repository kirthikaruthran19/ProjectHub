from django.core.management.base import BaseCommand
from django.db import transaction

from departments.models import Department
from designations.models import Designation


DEPARTMENT_DATA = [
    {
        "name": "Development",
        "code": "DEV",
        "description": "Software and application development.",
        "designations": [
            ("Software Developer", "SOFTWARE_DEVELOPER"),
            ("Frontend Developer", "FRONTEND_DEVELOPER"),
            ("Backend Developer", "BACKEND_DEVELOPER"),
            ("Full Stack Developer", "FULL_STACK_DEVELOPER"),
            ("React Developer", "REACT_DEVELOPER"),
            ("React Native Developer", "REACT_NATIVE_DEVELOPER"),
            ("Python Developer", "PYTHON_DEVELOPER"),
            ("Django Developer", "DJANGO_DEVELOPER"),
            ("Java Developer", "JAVA_DEVELOPER"),
            ("PHP Developer", "PHP_DEVELOPER"),
            (".NET Developer", "DOTNET_DEVELOPER"),
            ("Mobile App Developer", "MOBILE_APP_DEVELOPER"),
            ("Web Developer", "WEB_DEVELOPER"),
            ("Software Architect", "SOFTWARE_ARCHITECT"),
            ("Technical Lead", "TECHNICAL_LEAD"),
        ],
    },
    {
        "name": "Testing and Quality Assurance",
        "code": "QA",
        "description": "Software testing and quality assurance.",
        "designations": [
            ("QA Engineer", "QA_ENGINEER"),
            ("Manual Tester", "MANUAL_TESTER"),
            ("Automation Tester", "AUTOMATION_TESTER"),
            ("Software Test Engineer", "SOFTWARE_TEST_ENGINEER"),
            ("Performance Tester", "PERFORMANCE_TESTER"),
            ("Security Tester", "SECURITY_TESTER"),
            ("QA Analyst", "QA_ANALYST"),
            ("QA Lead", "QA_LEAD"),
            ("Test Manager", "TEST_MANAGER"),
        ],
    },
    {
        "name": "UI UX and Design",
        "code": "DESIGN",
        "description": "User experience, interface and graphic design.",
        "designations": [
            ("UI Designer", "UI_DESIGNER"),
            ("UX Designer", "UX_DESIGNER"),
            ("UI UX Designer", "UI_UX_DESIGNER"),
            ("Graphic Designer", "GRAPHIC_DESIGNER"),
            ("Web Designer", "WEB_DESIGNER"),
            ("Product Designer", "PRODUCT_DESIGNER"),
            ("Visual Designer", "VISUAL_DESIGNER"),
            ("Motion Graphics Designer", "MOTION_GRAPHICS_DESIGNER"),
            ("Design Lead", "DESIGN_LEAD"),
        ],
    },
    {
        "name": "Project Management",
        "code": "PM",
        "description": "Project planning, coordination and delivery.",
        "designations": [
            ("Project Manager", "PROJECT_MANAGER"),
            ("Project Lead", "PROJECT_LEAD"),
            ("Project Coordinator", "PROJECT_COORDINATOR"),
            ("Scrum Master", "SCRUM_MASTER"),
            ("Delivery Manager", "DELIVERY_MANAGER"),
            ("Program Manager", "PROGRAM_MANAGER"),
            ("Product Manager", "PRODUCT_MANAGER"),
            ("Business Analyst", "BUSINESS_ANALYST"),
        ],
    },
    {
        "name": "Marketing",
        "code": "MKT",
        "description": "Marketing, branding and digital promotion.",
        "designations": [
            ("Marketing Executive", "MARKETING_EXECUTIVE"),
            ("Digital Marketing Executive", "DIGITAL_MARKETING_EXECUTIVE"),
            ("SEO Specialist", "SEO_SPECIALIST"),
            ("Social Media Manager", "SOCIAL_MEDIA_MANAGER"),
            ("Content Writer", "CONTENT_WRITER"),
            ("Content Strategist", "CONTENT_STRATEGIST"),
            ("Marketing Manager", "MARKETING_MANAGER"),
            ("Brand Manager", "BRAND_MANAGER"),
            ("Marketing Analyst", "MARKETING_ANALYST"),
        ],
    },
    {
        "name": "Sales and Business Development",
        "code": "SALES",
        "description": "Sales, business development and client relationships.",
        "designations": [
            ("Sales Executive", "SALES_EXECUTIVE"),
            ("Business Development Executive", "BUSINESS_DEVELOPMENT_EXECUTIVE"),
            ("Business Development Manager", "BUSINESS_DEVELOPMENT_MANAGER"),
            ("Account Manager", "ACCOUNT_MANAGER"),
            ("Sales Manager", "SALES_MANAGER"),
            ("Presales Executive", "PRESALES_EXECUTIVE"),
            ("Client Relationship Manager", "CLIENT_RELATIONSHIP_MANAGER"),
            ("Account Executive", "ACCOUNT_EXECUTIVE"),
        ],
    },
    {
        "name": "Human Resources and Administration",
        "code": "HR",
        "description": "Human resources, recruitment and administration.",
        "designations": [
            ("HR Executive", "HR_EXECUTIVE"),
            ("HR Manager", "HR_MANAGER"),
            ("Talent Acquisition Specialist", "TALENT_ACQUISITION_SPECIALIST"),
            ("Recruiter", "RECRUITER"),
            ("Admin Executive", "ADMIN_EXECUTIVE"),
            ("Office Administrator", "OFFICE_ADMINISTRATOR"),
            ("HR Business Partner", "HR_BUSINESS_PARTNER"),
        ],
    },
    {
        "name": "Finance and Accounts",
        "code": "FIN",
        "description": "Finance, accounting and payroll operations.",
        "designations": [
            ("Accountant", "ACCOUNTANT"),
            ("Finance Executive", "FINANCE_EXECUTIVE"),
            ("Finance Manager", "FINANCE_MANAGER"),
            ("Accounts Manager", "ACCOUNTS_MANAGER"),
            ("Payroll Executive", "PAYROLL_EXECUTIVE"),
            ("Billing Executive", "BILLING_EXECUTIVE"),
            ("Financial Analyst", "FINANCIAL_ANALYST"),
        ],
    },
    {
        "name": "Data and Artificial Intelligence",
        "code": "AI",
        "description": "Data analytics, machine learning and AI development.",
        "designations": [
            ("Data Analyst", "DATA_ANALYST"),
            ("Data Scientist", "DATA_SCIENTIST"),
            ("Data Engineer", "DATA_ENGINEER"),
            ("Machine Learning Engineer", "MACHINE_LEARNING_ENGINEER"),
            ("AI Engineer", "AI_ENGINEER"),
            ("AI Developer", "AI_DEVELOPER"),
            ("BI Developer", "BI_DEVELOPER"),
            ("AI Research Engineer", "AI_RESEARCH_ENGINEER"),
        ],
    },
    {
        "name": "DevOps and Cloud",
        "code": "CLOUD",
        "description": "Cloud infrastructure, deployment and operations.",
        "designations": [
            ("DevOps Engineer", "DEVOPS_ENGINEER"),
            ("Cloud Engineer", "CLOUD_ENGINEER"),
            ("System Administrator", "SYSTEM_ADMINISTRATOR"),
            ("Network Engineer", "NETWORK_ENGINEER"),
            ("Site Reliability Engineer", "SITE_RELIABILITY_ENGINEER"),
            ("Infrastructure Engineer", "INFRASTRUCTURE_ENGINEER"),
            ("Cloud Architect", "CLOUD_ARCHITECT"),
        ],
    },
    {
        "name": "Technical and Customer Support",
        "code": "SUPPORT",
        "description": "Technical assistance and customer support.",
        "designations": [
            ("Technical Support Engineer", "TECHNICAL_SUPPORT_ENGINEER"),
            ("Customer Support Executive", "CUSTOMER_SUPPORT_EXECUTIVE"),
            ("Support Engineer", "SUPPORT_ENGINEER"),
            ("IT Support Specialist", "IT_SUPPORT_SPECIALIST"),
            ("Customer Success Manager", "CUSTOMER_SUCCESS_MANAGER"),
            ("Helpdesk Executive", "HELPDESK_EXECUTIVE"),
        ],
    },
    {
        "name": "Leadership and Management",
        "code": "LEAD",
        "description": "Organization and department leadership.",
        "designations": [
            ("Team Lead", "TEAM_LEAD"),
            ("Engineering Manager", "ENGINEERING_MANAGER"),
            ("Department Head", "DEPARTMENT_HEAD"),
            ("Chief Technology Officer", "CTO"),
            ("Chief Operating Officer", "COO"),
            ("Chief Executive Officer", "CEO"),
        ],
    },
]


class Command(BaseCommand):

    help = "Seed ProjectHub departments and designations."

    @transaction.atomic
    def handle(self, *args, **options):

        departments_created = 0
        designations_created = 0

        self.stdout.write(
            self.style.NOTICE(
                "Starting ProjectHub department and designation setup..."
            )
        )

        for department_data in DEPARTMENT_DATA:

            department, department_created = Department.objects.get_or_create(
                name=department_data["name"],
                defaults={
                    "code": department_data["code"],
                    "description": department_data["description"],
                    "status": "ACTIVE",
                },
            )

            if department_created:
                departments_created += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created department: {department.name}"
                    )
                )
            else:
                self.stdout.write(
                    f"Department already exists: {department.name}"
                )

            for designation_name, designation_code in department_data[
                "designations"
            ]:

                # First check whether this designation code already exists.
                designation = Designation.objects.filter(
                    code=designation_code
                ).first()

                if designation:
                    continue

                # Also prevent duplicates by name and department.
                designation = Designation.objects.filter(
                    name=designation_name,
                    department=department,
                ).first()

                if designation:
                    continue

                Designation.objects.create(
                    name=designation_name,
                    code=designation_code,
                    department=department,
                    description=(
                        f"{designation_name} in {department.name} department."
                    ),
                    status="ACTIVE",
                )

                designations_created += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created designation: {designation_name}"
                    )
                )

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "ProjectHub designation setup completed successfully!"
            )
        )

        self.stdout.write(
            f"New departments created: {departments_created}"
        )

        self.stdout.write(
            f"New designations created: {designations_created}"
        )