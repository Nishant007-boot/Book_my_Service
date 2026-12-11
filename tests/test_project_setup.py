from django.conf import settings
from django.test import SimpleTestCase


class ProjectSetupTests(SimpleTestCase):
    def test_health_endpoint_returns_ok(self):
        response = self.client.get("/api/health/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_postgresql_and_static_directory_configuration(self):
        self.assertEqual(
            settings.DATABASES["default"]["ENGINE"],
            "django.db.backends.postgresql",
        )

        static_roots = {str(path) for path in settings.STATICFILES_DIRS}
        for directory_name in ("html", "css", "js", "Assets"):
            self.assertTrue(
                any(directory_name in root for root in static_roots),
                directory_name,
            )
