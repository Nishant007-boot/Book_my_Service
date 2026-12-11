from django.contrib.auth.models import User
from rest_framework import serializers

from datetime import date

from .models import Booking, CustomerProfile, ServicePackage, Vehicle


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def create(self, validated_data):
        name = validated_data["name"].strip()
        email = validated_data["email"]
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data["password"],
            first_name=name.split(" ", 1)[0],
            last_name=name.split(" ", 1)[1] if " " in name else "",
        )
        profile = user.customer_profile
        profile.role = CustomerProfile.Role.CUSTOMER
        profile.status = CustomerProfile.Status.ACTIVE
        profile.save()
        return user


class CustomerProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.get_full_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = CustomerProfile
        fields = ("id", "name", "email", "phone", "address", "role", "status")
        read_only_fields = ("id", "role", "status")

    def update(self, instance, validated_data):
        name = self.initial_data.get("name")
        if name is not None:
            name = str(name).strip()
            parts = name.split(" ", 1)
            instance.user.first_name = parts[0]
            instance.user.last_name = parts[1] if len(parts) == 2 else ""
            instance.user.save(update_fields=("first_name", "last_name"))
        return super().update(instance, validated_data)


class ServicePackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServicePackage
        fields = (
            "id",
            "name",
            "category",
            "price",
            "duration",
            "description",
            "active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price must be zero or greater.")
        return value


class BookingSerializer(serializers.ModelSerializer):
    vehicle_registration = serializers.CharField(write_only=True)
    vehicle_make = serializers.CharField(write_only=True)
    vehicle_model_year = serializers.CharField(write_only=True)

    class Meta:
        model = Booking
        fields = (
            "id",
            "reference",
            "customer",
            "vehicle",
            "service",
            "vehicle_registration",
            "vehicle_make",
            "vehicle_model_year",
            "requested_date",
            "notes",
            "stage",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "reference",
            "customer",
            "vehicle",
            "created_at",
            "updated_at",
        )

    def validate_requested_date(self, value):
        if value < date.today():
            raise serializers.ValidationError("Requested date cannot be in the past.")
        return value

    def validate_notes(self, value):
        if not value.strip():
            raise serializers.ValidationError("Please describe the vehicle service or problem.")
        return value.strip()

    def validate_service(self, value):
        if not value.active:
            raise serializers.ValidationError("This service package is not currently available.")
        return value

    def validate(self, attrs):
        request = self.context.get("request")
        if request and "stage" in attrs:
            profile = getattr(request.user, "customer_profile", None)
            is_admin = request.user.is_staff or (
                profile and profile.role == CustomerProfile.Role.ADMIN
            )
            if not is_admin:
                raise serializers.ValidationError(
                    {"stage": "Customers cannot change booking stage."}
                )
        return attrs

    def create(self, validated_data):
        vehicle_registration = validated_data.pop("vehicle_registration")
        vehicle_make = validated_data.pop("vehicle_make")
        vehicle_model_year = validated_data.pop("vehicle_model_year")
        profile = self.context["request"].user.customer_profile
        vehicle, _ = Vehicle.objects.get_or_create(
            customer=profile,
            registration_number=vehicle_registration.strip().upper(),
            defaults={
                "make_name": vehicle_make.strip(),
                "model_year": vehicle_model_year.strip(),
            },
        )
        if vehicle.make_name != vehicle_make.strip():
            vehicle.make_name = vehicle_make.strip()
            vehicle.model_year = vehicle_model_year.strip()
            vehicle.save(update_fields=("make_name", "model_year"))
        return Booking.objects.create(
            customer=profile,
            vehicle=vehicle,
            **validated_data,
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data.update(
            {
                "customer": instance.customer.user.get_full_name()
                or instance.customer.user.email,
                "customer_email": instance.customer.user.email,
                "customer_phone": instance.customer.phone,
                "vehicle_registration": instance.vehicle.registration_number,
                "vehicle_name": instance.vehicle.make_name,
                "vehicle_make": instance.vehicle.make_name,
                "vehicle_model_year": instance.vehicle.model_year,
                "service_name": instance.service.name,
                "service": instance.service.id,
            }
        )
        return data

