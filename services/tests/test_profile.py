from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from services.models import CustomerProfile


class ProfileTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="nishanth@example.com",
            email="nishanth@example.com",
            password="StrongPass123!",
        )
        self.profile = self.user.customer_profile
        self.profile.phone = "9876543210"
        self.profile.address = "Dindigul"
        self.profile.save(update_fields=("phone", "address"))
        login = self.client.post(
            "/api/auth/login/",
            {"email": "nishanth@example.com", "password": "StrongPass123!"},
            format="json",
        )
        self.access = login.json()["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

    def test_authenticated_user_can_get_and_update_own_profile(self):
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["email"], "nishanth@example.com")

        updated = self.client.patch(
            "/api/profile/me/",
            {"name": "Nishanth Kumar", "phone": "9999999999", "address": "Madurai"},
            format="json",
        )

        self.assertEqual(updated.status_code, 200)
        self.profile.refresh_from_db()
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "Nishanth")
        self.assertEqual(self.profile.phone, "9999999999")
        self.assertEqual(self.profile.address, "Madurai")

    def test_profile_detail_route_for_another_id_is_not_exposed(self):
        other = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass123!",
        )
        other_profile = other.customer_profile

        response = self.client.get(f"/api/profile/{other_profile.id}/")

        self.assertEqual(response.status_code, 404)

    def test_blocked_profile_and_dashboard_access_are_denied(self):
        self.profile.status = "blocked"
        self.profile.save(update_fields=("status",))

        profile = self.client.get("/api/auth/me/")
        dashboard = self.client.get("/api/dashboard/me/")

        self.assertEqual(profile.status_code, 403)
        self.assertEqual(dashboard.status_code, 403)
