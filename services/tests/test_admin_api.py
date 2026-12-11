from datetime import date, timedelta

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from services.models import (
    Booking,
    CustomerProfile,
    ServicePackage,
    SiteSetting,
    Vehicle,
)


class AdminApiTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass123!",
        )
        self.customer_profile = self.customer.customer_profile

        self.admin = User.objects.create_user(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass123!",
            is_staff=True,
        )
        self.admin_profile = self.admin.customer_profile
        self.admin_profile.role = CustomerProfile.Role.ADMIN
        self.admin_profile.save(update_fields=("role",))

        self.service = ServicePackage.objects.create(
            name="Basic Car Service",
            category="Car Care",
            price="2499.00",
            duration="3 Hours",
            description="General service",
        )

    def authenticate(self, user):
        login = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": "StrongPass123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}"
        )

    def test_customer_is_denied_admin_endpoints(self):
        self.authenticate(self.customer)

        users = self.client.get("/api/users/")
        settings = self.client.get("/api/settings/")
        dashboard = self.client.get("/api/dashboard/admin/")

        self.assertIn(users.status_code, (403, 401))
        self.assertIn(settings.status_code, (403, 401))
        self.assertIn(dashboard.status_code, (403, 401))

    def test_admin_can_list_create_update_block_and_delete_user(self):
        self.authenticate(self.admin)

        listed = self.client.get("/api/users/")
        self.assertEqual(listed.status_code, 200)

        created = self.client.post(
            "/api/users/",
            {
                "name": "New Customer",
                "email": "new.customer@example.com",
                "password": "StrongPass123!",
                "phone": "9999999999",
                "address": "Madurai",
                "role": "customer",
                "status": "active",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        user_id = created.json()["id"]

        updated = self.client.patch(
            f"/api/users/{user_id}/",
            {"status": "blocked", "phone": "8888888888"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["status"], "blocked")

        deleted = self.client.delete(f"/api/users/{user_id}/")
        self.assertEqual(deleted.status_code, 204)

    def test_admin_settings_are_singleton_and_validated(self):
        self.authenticate(self.admin)

        first = self.client.get("/api/settings/")
        self.assertEqual(first.status_code, 200)

        updated = self.client.patch(
            "/api/settings/",
            {
                "station_name": "Madurai Auto Care",
                "address": "Near Mattuthavani",
                "support_email": "support@example.com",
                "bookings_open": True,
                "maintenance_mode": False,
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["station_name"], "Madurai Auto Care")
        self.assertEqual(SiteSetting.objects.count(), 1)

        invalid = self.client.patch(
            "/api/settings/",
            {"support_email": "not-an-email", "address": ""},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

    def test_admin_dashboard_aggregates_database_records(self):
        vehicle = Vehicle.objects.create(
            customer=self.customer_profile,
            registration_number="TN57-AA-2001",
            make_name="Honda City",
            model_year="2022",
        )
        Booking.objects.create(
            customer=self.customer_profile,
            vehicle=vehicle,
            service=self.service,
            requested_date=date.today() + timedelta(days=2),
            notes="Inspect brakes",
            stage="checking",
        )

        self.authenticate(self.admin)
        response = self.client.get("/api/dashboard/admin/")

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_bookings"], 1)
        self.assertEqual(data["active_bookings"], 1)
        self.assertEqual(data["completed_bookings"], 0)
        self.assertEqual(data["total_services"], 1)
        self.assertGreaterEqual(data["total_users"], 2)
