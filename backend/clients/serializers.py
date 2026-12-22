from rest_framework import serializers

from .models import Client, ClientActivity


class ClientSerializer(serializers.ModelSerializer):

    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Client

        fields = [
            "id",
            "client_code",
            "company_name",
            "industry",
            "website",
            "contact_person",
            "email",
            "phone_number",
            "alternate_phone",
            "address",
            "city",
            "state",
            "country",
            "postal_code",
            "status",
            "notes",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.username
        return None

    def validate_client_code(self, value):
        value = value.strip().upper()

        if not value:
            raise serializers.ValidationError(
                "Client code is required."
            )

        queryset = Client.objects.filter(
            client_code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "This client code already exists."
            )

        return value

    def validate_company_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Company name is required."
            )

        queryset = Client.objects.filter(
            company_name__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "A client with this company name already exists."
            )

        return value

    def validate_contact_person(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Contact person is required."
            )

        return value

    def validate_phone_number(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Phone number is required."
            )

        if not value.replace("+", "").replace("-", "").replace(" ", "").isdigit():
            raise serializers.ValidationError(
                "Enter a valid phone number."
            )

        return value

    def validate_alternate_phone(self, value):
        value = value.strip()

        if value and not value.replace("+", "").replace("-", "").replace(" ", "").isdigit():
            raise serializers.ValidationError(
                "Enter a valid alternate phone number."
            )

        return value

    def validate_website(self, value):
        return value.strip()

    def validate_email(self, value):
        return value.strip().lower()


class ClientActivitySerializer(serializers.ModelSerializer):

    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ClientActivity

        fields = [
            "id",
            "client",
            "performed_by",
            "performed_by_name",
            "action",
            "description",
            "old_value",
            "new_value",
            "created_at",
        ]

        read_only_fields = fields

    def get_performed_by_name(self, obj):
        if obj.performed_by:
            return (
                obj.performed_by.get_full_name()
                or obj.performed_by.username
            )

        return "System"