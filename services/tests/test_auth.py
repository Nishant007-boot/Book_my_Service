from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from services.models import CustomerProfile


class AuthenticationTests(APITestCase):
    def test_invalid_credentials_show_api_error(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "missing@example.com", "password": "WrongPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        self.assertIn("Invalid email or password", response.json()["detail"])

    def test_register_creates_customer_and_returns_jwt(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "Nishanth",
                "email": "nishanth@example.com",
                "password": "StrongPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())
        self.assertTrue(User.objects.filter(email="nishanth@example.com").exists())
        profile = CustomerProfile.objects.get(user__email="nishanth@example.com")
        self.assertRegex(profile.customer_id, r"^CUS-\d{5}$")
        self.assertEqual(profile.role, "customer")
        self.assertEqual(profile.status, "active")

    def test_duplicate_email_is_rejected(self):
        User.objects.create_user(
            username="nishanth@example.com",
            email="nishanth@example.com",
            password="StrongPass123!",
        )

        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "Another Name",
                "email": "nishanth@example.com",
                "password": "StrongPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_login_returns_jwt_for_active_customer(self):
        user = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass123!",
        )

        response = self.client.post(
            "/api/auth/login/",
            {"email": "customer@example.com", "password": "StrongPass123!"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())

    def test_blocked_customer_login_is_rejected(self):
        user = User.objects.create_user(
            username="blocked@example.com",
            email="blocked@example.com",
            password="StrongPass123!",
        )
        profile = user.customer_profile
        profile.status = CustomerProfile.Status.BLOCKED
        profile.save(update_fields=("status",))

        response = self.client.post(
            "/api/auth/login/",
            {"email": "blocked@example.com", "password": "StrongPass123!"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_refresh_and_logout(self):
        user = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass123!",
        )
        login = self.client.post(
            "/api/auth/login/",
            {"email": "customer@example.com", "password": "StrongPass123!"},
            format="json",
        )
        refresh = login.json()["refresh"]

        refreshed = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.json())

        logout = self.client.post(
            "/api/auth/logout/",
            {"refresh": refreshed.json().get("refresh", refresh)},
            format="json",
            HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}",
        )
        self.assertEqual(logout.status_code, 200)

    def test_me_requires_authentication(self):
        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 401)

    def test_blocked_user_cannot_refresh_or_retain_access(self):
        user = User.objects.create_user(
            username="blocked-refresh@example.com",
            email="blocked-refresh@example.com",
            password="StrongPass123!",
        )
        profile = user.customer_profile
        profile.status = CustomerProfile.Status.BLOCKED
        profile.save(update_fields=("status",))
        refresh = str(RefreshToken.for_user(user))

        response = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )

        self.assertEqual(response.status_code, 403)
