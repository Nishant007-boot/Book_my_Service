from datetime import date, timedelta

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from services.models import CustomerProfile, ServicePackage


class EndToEndServiceFlowTests(APITestCase):
    def test_customer_booking_and_admin_completion_flow(self):
        service = ServicePackage.objects.create(
            name="Comprehensive Car Care",
            category="Car Care",
            price="4499.00",
            duration="5 Hours",
            description="Full maintenance",
            active=True,
        )

        registered = self.client.post(
            "/api/auth/register/",
            {
                "name": "Integration Customer",
                "email": "integration@example.com",
                "password": "StrongPass123!",
            },
            format="json",
        )
        self.assertEqual(registered.status_code, 201)
        access = registered.json()["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        created = self.client.post(
            "/api/bookings/",
            {
                "service": service.id,
                "vehicle_registration": "TN57-IN-2026",
                "vehicle_make": "Honda City",
                "vehicle_model_year": "2026",
                "requested_date": str(date.today() + timedelta(days=3)),
                "notes": "Complete inspection and wash",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        booking_id = created.json()["id"]

        dashboard = self.client.get("/api/dashboard/me/")
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.json()["total"], 1)
        self.assertEqual(dashboard.json()["active"], 1)

        admin = User.objects.create_user(
            username="integration-admin@example.com",
            email="integration-admin@example.com",
            password="StrongPass123!",
            is_staff=True,
        )
        admin_profile = admin.customer_profile
        admin_profile.role = CustomerProfile.Role.ADMIN
        admin_profile.save(update_fields=("role",))

        login = self.client.post(
            "/api/auth/login/",
            {
                "email": "integration-admin@example.com",
                "password": "StrongPass123!",
            },
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}"
        )

        completed = self.client.patch(
            f"/api/bookings/{booking_id}/",
            {"stage": "completed", "notes": "Service completed successfully"},
            format="json",
        )
        self.assertEqual(completed.status_code, 200)
        self.assertEqual(completed.json()["stage"], "completed")
