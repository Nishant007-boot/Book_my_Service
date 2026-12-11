import secrets

from django.conf import settings
from django.db import models
from django.db.models import Q


class CustomerProfile(models.Model):
    class Role(models.TextChoices):
        CUSTOMER = "customer", "Customer"
        ADMIN = "admin", "Admin"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        BLOCKED = "blocked", "Blocked"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_profile",
    )
    customer_id = models.CharField(max_length=12, unique=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CUSTOMER)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)

    def save(self, *args, **kwargs):
        if not self.customer_id:
            while True:
                candidate = f"CUS-{secrets.randbelow(90000) + 10000}"
                if not CustomerProfile.objects.filter(customer_id=candidate).exists():
                    self.customer_id = candidate
                    break
        super().save(*args, **kwargs)

    def __str__(self):
        return self.user.get_full_name() or self.user.email or self.user.username


class Vehicle(models.Model):
    customer = models.ForeignKey(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="vehicles",
    )
    registration_number = models.CharField(max_length=30)
    make_name = models.CharField(max_length=100)
    model_year = models.CharField(max_length=20)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("customer", "registration_number"),
                name="unique_vehicle_registration_per_customer",
            )
        ]

    def save(self, *args, **kwargs):
        self.registration_number = self.registration_number.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.registration_number} - {self.make_name}"


class ServicePackage(models.Model):
    name = models.CharField(max_length=120, unique=True)
    category = models.CharField(max_length=50)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    duration = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(price__gt=0),
                name="service_price_must_be_positive",
            )
        ]
        ordering = ("name",)

    def __str__(self):
        return self.name


class Booking(models.Model):
    class Stage(models.TextChoices):
        CHECKING = "checking", "Checking"
        SERVICING = "servicing", "Servicing"
        FINISHING = "finishing", "Finishing"
        COMPLETED = "completed", "Completed"

    reference = models.CharField(max_length=8, unique=True, editable=False)
    customer = models.ForeignKey(
        CustomerProfile,
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    vehicle = models.ForeignKey(Vehicle, on_delete=models.PROTECT, related_name="bookings")
    service = models.ForeignKey(
        ServicePackage,
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    requested_date = models.DateField()
    notes = models.TextField(blank=True)
    stage = models.CharField(
        max_length=20,
        choices=Stage.choices,
        default=Stage.CHECKING,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)

    def save(self, *args, **kwargs):
        if not self.reference:
            while True:
                candidate = f"BK-{secrets.randbelow(90000) + 10000}"
                if not Booking.objects.filter(reference=candidate).exists():
                    self.reference = candidate
                    break
        super().save(*args, **kwargs)

    def __str__(self):
        return self.reference


class SiteSetting(models.Model):
    singleton_id = models.PositiveSmallIntegerField(default=1, editable=False, primary_key=True)
    station_name = models.CharField(
        max_length=150,
        default="Honda Service Station — Book My Service",
    )
    address = models.TextField(default="")
    support_email = models.EmailField(default="support@bookmyservice.com")
    bookings_open = models.BooleanField(default=True)
    maintenance_mode = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        self.singleton_id = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(singleton_id=1)
        return obj

    def delete(self, *args, **kwargs):
        return None

    def __str__(self):
        return self.station_name

# Create your models here.
