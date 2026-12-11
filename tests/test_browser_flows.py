from datetime import date, timedelta
from time import time

from playwright.sync_api import sync_playwright


BASE_URL = "http://127.0.0.1:8000"


def assert_no_horizontal_overflow(page, label):
    overflow = page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )
    if overflow > 1:
        raise AssertionError(f"{label} has {overflow}px horizontal overflow")


def run():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda message: print(f"BROWSER_CONSOLE: {message.type}: {message.text}"))
        page.on("pageerror", lambda error: print(f"BROWSER_PAGE_ERROR: {error}"))

        for path in (
            "/html/index.html",
            "/html/services.html",
            "/html/booking.html",
            "/html/login.html",
            "/html/register.html",
            "/html/profile.html",
            "/html/home.html",
        ):
            for width in (1440, 768, 390):
                page.set_viewport_size({"width": width, "height": 900})
                page.goto(BASE_URL + path, wait_until="domcontentloaded")
                page.wait_for_timeout(250)
                assert_no_horizontal_overflow(page, f"{path} @ {width}px")

        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(BASE_URL + "/html/index.html", wait_until="domcontentloaded")
        page.locator("#home h1").wait_for()

        page.goto(BASE_URL + "/html/services.html", wait_until="domcontentloaded")
        page.locator(".package-card").first.wait_for(timeout=10000)

        page.goto(BASE_URL + "/html/login.html", wait_until="domcontentloaded")
        page.locator("#username").fill("unknown-user@example.com")
        page.locator("#password").fill("WrongPassword123!")
        page.locator("#loginForm button[type='submit']").click()
        page.locator("#message").wait_for(timeout=10000)
        invalid_message = page.locator("#message").inner_text()
        if "Invalid email or password" not in invalid_message:
            raise AssertionError(f"Unexpected invalid-login message: {invalid_message}")

        email = f"browser-{int(time())}@example.com"
        password = "StrongPass123!"
        page.goto(BASE_URL + "/html/register.html", wait_until="domcontentloaded")
        page.locator("#rusername").fill("Browser Customer")
        page.locator("#remail").fill(email)
        page.locator("#rpassword").fill(password)
        page.locator("#rcpassword").fill(password)
        page.locator("#registerForm button[type='submit']").click()
        page.wait_for_url("**/html/login.html", timeout=10000)

        page.locator("#username").fill(email)
        page.locator("#password").fill(password)
        page.locator("#loginForm button[type='submit']").click()
        page.wait_for_url("**/html/profile.html", timeout=10000)

        page.goto(BASE_URL + "/html/booking.html", wait_until="domcontentloaded")
        page.locator("#service-package").wait_for(timeout=10000)
        page.wait_for_timeout(500)
        page.locator("#name").fill("Browser Customer")
        page.locator("#email").fill(email)
        page.locator("#mobile").fill("9999999999")
        page.locator("#vehicle-no").fill("TN57-BM-2026")
        page.locator("#vehicle-name").fill("Honda City")
        page.locator("#vehicle-model").fill("2026")
        page.locator("#booking-date").fill(str(date.today() + timedelta(days=3)))
        page.locator("#problem").fill("Browser smoke test booking")
        page.locator("#service-package").select_option(index=1)
        page.locator("#bookingForm button[type='submit']").click()
        page.locator("#bookingSuccess").wait_for(state="visible", timeout=10000)

        page.goto(BASE_URL + "/html/profile.html", wait_until="domcontentloaded")
        page.locator("#kpiUserTotal").wait_for(timeout=10000)
        page.wait_for_function(
            "() => Number(document.querySelector('#kpiUserTotal')?.textContent || 0) >= 1",
            timeout=10000,
        )
        total = page.locator("#kpiUserTotal").inner_text()
        if int(total) < 1:
            raise AssertionError("Profile dashboard did not show the browser booking")
        customer_badge = page.locator(".cus-badge").inner_text()
        if not customer_badge.startswith("Cus ID: CUS-"):
            raise AssertionError(f"Customer ID was not generated: {customer_badge}")

        page.goto(BASE_URL + "/html/login.html?next=admin", wait_until="domcontentloaded")
        page.locator("#username").fill("admin@admin")
        page.locator("#password").fill("1234")
        page.locator("#loginForm button[type='submit']").click()
        page.wait_for_url("**/html/home.html", timeout=10000)
        page.locator("#kpiTotalBookings").wait_for(timeout=10000)
        page.wait_for_function(
            "() => document.querySelectorAll('#bookingsTableBody tr').length > 0",
            timeout=10000,
        )
        booking_rows = page.locator("#bookingsTableBody").inner_text()
        if "Browser Customer" not in booking_rows and "Browser" not in booking_rows:
            raise AssertionError("Customer booking did not appear in the admin panel")

        browser.close()


if __name__ == "__main__":
    run()
    print("Browser smoke flows passed.")
