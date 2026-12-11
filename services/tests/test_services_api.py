from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from services.models import CustomerProfile, ServicePackage


class ServiceApiTests(APITestCase):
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

        self.active = ServicePackage.objects.create(
            name="Basic Car Service",
            category="Car Care",
            price="2499.00",
            duration="3 Hours",
            description="General service",
            active=True,
        )
        self.hidden = ServicePackage.objects.create(
            name="Hidden Bike Service",
            category="Bike & Scooter",
            price="799.00",
            duration="90 Mins",
            description="Hidden package",
            active=False,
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

    def test_public_list_returns_active_services_only(self):
        response = self.client.get("/api/services/")

        self.assertEqual(response.status_code, 200)
        names = [item["name"] for item in response.json()]
        self.assertIn("Basic Car Service", names)
        self.assertNotIn("Hidden Bike Service", names)

    def test_admin_can_create_update_and_delete_service(self):
        self.authenticate(self.admin)

        created = self.client.post(
            "/api/services/",
            {
                "name": "AC Deep Clean",
                "category": "AC & Diagnostics",
                "price": "1999.00",
                "duration": "2 Hours",
                "description": "AC condenser clean",
                "active": True,
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        service_id = created.json()["id"]

        updated = self.client.patch(
            f"/api/services/{service_id}/",
            {"price": "2099.00", "active": False},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["price"], "2099.00")

        deleted = self.client.delete(f"/api/services/{service_id}/")
        self.assertEqual(deleted.status_code, 204)

    def test_customer_cannot_create_update_or_delete_service(self):
        self.authenticate(self.customer)

        created = self.client.post(
            "/api/services/",
            {
                "name": "Unauthorized Service",
                "category": "Car Care",
                "price": "100.00",
                "duration": "1 Hour",
                "description": "No",
                "active": True,
            },
            format="json",
        )
        self.assertIn(created.status_code, (403, 401))

        updated = self.client.patch(
            f"/api/services/{self.active.id}/",
            {"price": "1.00"},
            format="json",
        )
        self.assertIn(updated.status_code, (403, 401))

        deleted = self.client.delete(f"/api/services/{self.active.id}/")
        self.assertIn(deleted.status_code, (403, 401))

    def test_admin_can_list_and_retrieve_hidden_service(self):
        self.authenticate(self.admin)

        listed = self.client.get("/api/services/")
        self.assertEqual(listed.status_code, 200)
        names = [item["name"] for item in listed.json()]
        self.assertIn("Hidden Bike Service", names)

        detail = self.client.get(f"/api/services/{self.hidden.id}/")
        self.assertEqual(detail.status_code, 200)

    def test_admin_cannot_create_negative_or_duplicate_service(self):
        self.authenticate(self.admin)

        negative = self.client.post(
            "/api/services/",
            {
                "name": "Negative Service",
                "category": "Car Care",
                "price": "-1.00",
                "duration": "1 Hour",
                "description": "Invalid",
                "active": True,
            },
            format="json",
        )
        self.assertEqual(negative.status_code, 400)

        duplicate = self.client.post(
            "/api/services/",
            {
                "name": "Basic Car Service",
                "category": "Car Care",
                "price": "250.00",
                "duration": "1 Hour",
                "description": "Duplicate",
                "active": True,
            },
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)
