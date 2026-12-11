from datetime import date, timedelta

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import TestCase

from services.models import (
    Booking,
    CustomerProfile,
    ServicePackage,
    SiteSetting,
    Vehicle,
)


class ModelTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass123!",
        )
        self.profile = self.user.customer_profile
        self.profile.phone = "9876543210"
        self.profile.address = "Dindigul"
        self.profile.save(update_fields=("phone", "address"))

    def test_customer_profile_is_one_to_one_with_user(self):
        self.assertEqual(self.profile.user, self.user)
        self.assertEqual(self.user.customer_profile, self.profile)

    def test_service_name_is_unique_and_price_must_be_positive(self):
        ServicePackage.objects.create(
            name="Basic Car Service",
            category="Car Care",
            price="2499.00",
            duration="3 Hours",
            description="General service",
        )

        with self.assertRaises(IntegrityError), transaction.atomic():
            ServicePackage.objects.create(
                name="Basic Car Service",
                category="Car Care",
                price="2499.00",
                duration="3 Hours",
                description="Duplicate",
            )

        negative = ServicePackage(
            name="Negative Price",
            category="Car Care",
            price="-1.00",
            duration="1 Hour",
            description="Invalid",
        )
        with self.assertRaises(ValidationError):
            negative.full_clean()

    def test_zero_service_price_is_rejected(self):
        zero = ServicePackage(
            name="Free Service",
            category="Car Care",
            price="0.00",
            duration="1 Hour",
            description="Invalid",
        )
        with self.assertRaises(ValidationError):
            zero.full_clean()

    def test_vehicle_registration_is_unique_per_customer(self):
        Vehicle.objects.create(
            customer=self.profile,
            registration_number="TN57-AA-1001",
            make_name="Tata Tiago",
            model_year="2024",
        )

        with self.assertRaises(IntegrityError), transaction.atomic():
            Vehicle.objects.create(
                customer=self.profile,
                registration_number="TN57-AA-1001",
                make_name="Honda City",
                model_year="2023",
            )

    def test_booking_stage_choices_and_reference_format(self):
        vehicle = Vehicle.objects.create(
            customer=self.profile,
            registration_number="TN57-AA-1002",
            make_name="Tata Tiago",
            model_year="2024",
        )
        service = ServicePackage.objects.create(
            name="Comprehensive Car Care",
            category="Car Care",
            price="4499.00",
            duration="5 Hours",
            description="Complete care",
        )
        booking = Booking.objects.create(
            customer=self.profile,
            vehicle=vehicle,
            service=service,
            requested_date=date.today() + timedelta(days=1),
            notes="Routine service",
        )

        booking.full_clean()
        self.assertRegex(booking.reference, r"^BK-\d{5}$")
        self.assertEqual(booking.stage, "checking")

    def test_site_setting_uses_one_singleton_row(self):
        first = SiteSetting.objects.create(station_name="Book My Service")
        second = SiteSetting.load()

        self.assertEqual(first, second)
