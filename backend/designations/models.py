from django.db import models


class Designation(models.Model):

    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
    ]

    name = models.CharField(max_length=150)

    code = models.CharField(
        max_length=30,
        unique=True
    )

    department = models.ForeignKey(
        "departments.Department",
        on_delete=models.PROTECT,
        related_name="designations",
        null=True,
        blank=True
    )

    description = models.TextField(
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default="ACTIVE"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "designations"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "department"],
                name="unique_designation_per_department"
            )
        ]
        verbose_name = "Designation"
        verbose_name_plural = "Designations"

    def __str__(self):
        return f"{self.name} - {self.department.name if self.department else 'Unassigned'}"