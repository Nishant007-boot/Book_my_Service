import re
from pathlib import Path

from django.conf import settings
from django.test import SimpleTestCase


class UiContractTests(SimpleTestCase):
    pages = (
        "html/index.html",
        "html/services.html",
        "html/booking.html",
        "html/login.html",
        "html/register.html",
        "html/profile.html",
        "html/home.html",
    )

    def setUp(self):
        self.base_dir = Path(settings.BASE_DIR)

    def test_pages_have_exactly_one_main_landmark(self):
        for relative in self.pages:
            content = (self.base_dir / relative).read_text(encoding="utf-8")
            count = len(re.findall(r"<main(?:\s|>)", content, flags=re.IGNORECASE))
            self.assertEqual(count, 1, relative)

    def test_page_ids_are_unique(self):
        for relative in self.pages:
            content = (self.base_dir / relative).read_text(encoding="utf-8")
            ids = re.findall(r'\bid="([^"]+)"', content)
            self.assertEqual(len(ids), len(set(ids)), relative)

    def test_form_labels_reference_existing_controls(self):
        for relative in self.pages:
            content = (self.base_dir / relative).read_text(encoding="utf-8")
            ids = set(re.findall(r'\bid="([^"]+)"', content))
            labels = re.findall(r'<label[^>]+for="([^"]+)"', content)
            for control_id in labels:
                self.assertIn(control_id, ids, f"{relative}: {control_id}")
