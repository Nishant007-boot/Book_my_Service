from django.contrib.auth.models import User
from rest_framework import serializers

from .models import CustomerProfile, ServicePackage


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

