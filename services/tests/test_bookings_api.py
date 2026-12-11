from datetime import date, timedelta

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from services.models import CustomerProfile, ServicePackage


class BookingApiTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass123!",
        )
        self.customer_profile = self.customer.customer_profile

        self.other = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass123!",
        )
        self.other_profile = self.other.customer_profile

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
            active=True,
        )
        self.hidden = ServicePackage.objects.create(
            name="Hidden Service",
            category="Car Care",
            price="999.00",
            duration="1 Hour",
            description="Unavailable",
            active=False,
        )

    def authenticate(self, user):
        login = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}"
        )

    def booking_payload(self, service=None):
        return {
            "service": (service or self.service).id,
            "vehicle_registration": "TN57-AA-1001",
            "vehicle_make": "Tata Tiago",
            "vehicle_model_year": "2024",
            "requested_date": str(date.today() + timedelta(days=2)),
            "notes": "Please inspect brake noise.",
        }

    def test_guest_cannot_create_booking(self):
        response = self.client.post(
            "/api/bookings/",
            self.booking_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_customer_can_create_and_list_only_owned_booking(self):
        self.authenticate(self.customer)
        created = self.client.post(
            "/api/bookings/",
            self.booking_payload(),
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertRegex(created.json()["reference"], r"^BK-\d{5}$")

        own = self.client.get("/api/bookings/me/")
        self.assertEqual(own.status_code, 200)
        self.assertEqual(len(own.json()), 1)

        self.authenticate(self.other)
        foreign = self.client.get("/api/bookings/me/")
        self.assertEqual(foreign.status_code, 200)
        self.assertEqual(foreign.json(), [])

    def test_customer_cannot_view_other_booking_or_change_stage(self):
        self.authenticate(self.customer)
        created = self.client.post(
            "/api/bookings/",
            self.booking_payload(),
            format="json",
        )
        booking_id = created.json()["id"]

        self.authenticate(self.other)
        detail = self.client.get(f"/api/bookings/{booking_id}/")
        self.assertEqual(detail.status_code, 404)

        stage = self.client.patch(
            f"/api/bookings/{booking_id}/",
            {"stage": "completed"},
            format="json",
        )
        self.assertIn(stage.status_code, (403, 404))

    def test_customer_cannot_create_past_hidden_or_empty_booking(self):
        self.authenticate(self.customer)

        past = self.booking_payload()
        past["requested_date"] = str(date.today() - timedelta(days=1))
        past_response = self.client.post("/api/bookings/", past, format="json")
        self.assertEqual(past_response.status_code, 400)

        hidden = self.booking_payload(self.hidden)
        hidden_response = self.client.post("/api/bookings/", hidden, format="json")
        self.assertEqual(hidden_response.status_code, 400)

        empty = self.booking_payload()
        empty["notes"] = ""
        empty_response = self.client.post("/api/bookings/", empty, format="json")
        self.assertEqual(empty_response.status_code, 400)

    def test_blocked_customer_cannot_create_booking(self):
        self.customer_profile.status = CustomerProfile.Status.BLOCKED
        self.customer_profile.save(update_fields=("status",))
        login = self.client.post(
            "/api/auth/login/",
            {"email": self.customer.email, "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 403)

    def test_admin_can_progress_stage_and_reject_invalid_stage(self):
        self.authenticate(self.customer)
        created = self.client.post(
            "/api/bookings/",
            self.booking_payload(),
            format="json",
        )
        booking_id = created.json()["id"]

        self.authenticate(self.admin)
        progressed = self.client.patch(
            f"/api/bookings/{booking_id}/",
            {"stage": "servicing", "notes": "Vehicle inspection started"},
            format="json",
        )
        self.assertEqual(progressed.status_code, 200)
        self.assertEqual(progressed.json()["stage"], "servicing")

        invalid = self.client.patch(
            f"/api/bookings/{booking_id}/",
            {"stage": "lost"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

    def test_customer_dashboard_and_admin_delete(self):
        self.authenticate(self.customer)
        created = self.client.post(
            "/api/bookings/",
            self.booking_payload(),
            format="json",
        )
        booking_id = created.json()["id"]

        dashboard = self.client.get("/api/dashboard/me/")
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.json()["total"], 1)
        self.assertEqual(dashboard.json()["active"], 1)
        self.assertEqual(dashboard.json()["completed"], 0)

        self.authenticate(self.admin)
        deleted = self.client.delete(f"/api/bookings/{booking_id}/")
        self.assertEqual(deleted.status_code, 204)
