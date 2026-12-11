from pathlib import Path

from django.conf import settings
from django.test import SimpleTestCase


class FrontendContractTests(SimpleTestCase):
    def setUp(self):
        self.base_dir = Path(settings.BASE_DIR)

    def test_pages_load_api_client(self):
        for relative in (
            "html/login.html",
            "html/register.html",
            "html/services.html",
            "html/booking.html",
            "html/profile.html",
            "html/home.html",
        ):
            content = (self.base_dir / relative).read_text(encoding="utf-8")
            self.assertIn(
                "/js/api-client.js",
                content,
                relative,
            )

    def test_application_js_has_no_localstorage_business_state(self):
        js_dir = self.base_dir / "js"
        combined = "\n".join(
            path.read_text(encoding="utf-8")
            for path in js_dir.glob("*.js")
        )
        for key in (
            "bms_admin_bookings",
            "bms_admin_services",
            "bms_admin_users",
            "bms_admin_settings",
            "bms_current_user",
        ):
            self.assertNotIn(key, combined)

    def test_admin_page_has_no_sessionstorage_gate(self):
        content = (self.base_dir / "html/home.html").read_text(encoding="utf-8")
        self.assertNotIn("bms_admin_gate", content)

    def test_api_client_clears_auth_and_redirects_on_final_401(self):
        content = (self.base_dir / "js/api-client.js").read_text(encoding="utf-8")
        self.assertIn("response.status === 401", content)
        self.assertIn("!getRefreshToken()", content)
        self.assertIn("clearAuth();", content)
        self.assertIn('window.location.href = "/html/login.html"', content)
