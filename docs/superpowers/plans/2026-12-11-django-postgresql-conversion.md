# Django PostgreSQL Conversion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the existing static service-booking website into a PostgreSQL-backed Django REST application with preserved pages and real customer/admin workflows.

**Architecture:** Preserve the existing HTML, CSS, JavaScript, and asset directories as the frontend. Add a Django project and `services` REST application, JWT authentication, role-based DRF permissions, PostgreSQL models, and API-client JavaScript that replaces browser-storage business state.

**Tech Stack:** Python 3.14, Django 6, Django REST Framework, Simple JWT, django-cors-headers, psycopg, PostgreSQL, pytest-django or Django test runner, existing Bootstrap 5 and Font Awesome.

**Spec:** `docs/superpowers/specs/2026-12-11-book-my-service-django-design.md`

## Global Constraints

- Preserve all existing public pages, admin pages, routes, navigation labels, and supported customer/admin use cases.
- Existing HTML/CSS/JavaScript/Assets files are retained and modified surgically rather than replaced or deleted.
- PostgreSQL is the local-development and production database; do not use SQLite or `localStorage` for application business state.
- Protect customer records and booking records with object-level authorization.
- Admin access requires Django staff/admin role; browser `sessionStorage` is not authorization.
- Add environment-based Django configuration and never commit database credentials or JWT secrets.
- Keep Bootstrap, Font Awesome, and the existing visual brand unless a page is intentionally redesigned.

## Review Focus

- A customer with no bookings sees a useful empty dashboard, not a default booking or another user's record. Owned by Task 6.
- An expired, revoked, or missing JWT receives `401` and the frontend redirects to login. Owned by Tasks 3 and 7.
- A blocked customer cannot log in or create a booking. Owned by Tasks 3 and 5.
- A customer cannot change booking stage, delete another customer's booking, or access admin CRUD. Owned by Tasks 5 and 6.
- An admin cannot set invalid prices, duplicate vehicle registrations, invalid booking stages, or close the only settings row. Owned by Tasks 2, 4, 5, and 6.

---

### Task 1: Scaffold Django and PostgreSQL Configuration

**Files:**
- Create: `manage.py`
- Create: `config/__init__.py`
- Create: `config/settings.py`
- Create: `config/urls.py`
- Create: `config/asgi.py`
- Create: `config/wsgi.py`
- Create: `services/__init__.py`
- Create: `services/apps.py`
- Create: `requirements.txt`
- Create: `.env.example`
- Modify: `.gitignore`
- Test: `tests/test_project_setup.py`

**Interfaces:**
- Consumes: environment variables `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_DB_NAME`, `DJANGO_DB_USER`, `DJANGO_DB_PASSWORD`, `DJANGO_DB_HOST`, `DJANGO_DB_PORT`.
- Produces: Django project, static asset discovery, PostgreSQL settings, and `/api/health/`.

- [ ] **Step 1: Write a failing project setup test**

```python
def test_health_endpoint_returns_ok(client):
    response = client.get("/api/health/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

Also assert settings use the PostgreSQL engine and static directories contain `html`, `css`, `js`, and `Assets`.

- [ ] **Step 2: Install dependencies and scaffold Django**

Run: `python -m pip install Django djangorestframework djangorestframework-simplejwt django-cors-headers "psycopg[binary]"`
Run: `django-admin startproject config .`
Run: `python manage.py startapp services`

Create `requirements.txt` with exact package names and compatible version constraints.

- [ ] **Step 3: Configure PostgreSQL and static files**

In `config/settings.py`, load environment variables with Django `environ` or a standard library helper. Set `DATABASES["default"]["ENGINE"]` to `django.db.backends.postgresql`. Configure `TEMPLATES.DIRS` to `[BASE_DIR / "html"]`, `STATICFILES_DIRS` to `[BASE_DIR / "css", BASE_DIR / "js", BASE_DIR / "Assets"]`, and DRF JWT authentication.

- [ ] **Step 4: Add page and API routing shells**

Implement `GET /api/health/` and route `/` plus every existing HTML route through Django `TemplateView` in `config/urls.py`. The existing files remain in `html/`; Django does not copy or rename them.

- [ ] **Step 5: Add environment template and ignore rules**

Create `.env.example` with all database variables but no real credentials. Add `.env`, `venv/`, `*.pyc`, `__pycache__/`, `media/`, `staticfiles/`, and test artifacts to `.gitignore`.

- [ ] **Step 6: Run setup tests**

Run: `python manage.py test tests.test_project_setup -v 2`
Expected: health endpoint passes and PostgreSQL engine/static configuration assertions pass.

### Task 2: Create Database Models and Seed Command

**Files:**
- Create: `services/models.py`
- Create: `services/admin.py`
- Create: `services/migrations/0001_initial.py`
- Create: `services/management/commands/seed_demo.py`
- Test: `services/tests/test_models.py`

**Interfaces:**
- Produces: `CustomerProfile`, `Vehicle`, `ServicePackage`, `Booking`, `SiteSetting`.
- Booking stage constants: `checking`, `servicing`, `finishing`, `completed`.
- Booking reference format: `BK-` plus five digits, generated by the model or service function.

- [ ] **Step 1: Write model failing tests**

Test unique customer email, unique service name, positive service price, valid owner vehicle registration, booking stage validity, and setting singleton behavior.

- [ ] **Step 2: Implement models**

Use Django `User` one-to-one with `CustomerProfile`; fields `phone`, `address`, `role`, and `status`. Implement `Vehicle(customer, registration_number, make_name, model_year)`. Implement `ServicePackage(name, category, price, duration, description, active)`. Implement `Booking(reference, customer, vehicle, service, requested_date, notes, stage)`. Implement `SiteSetting` single-row settings.

- [ ] **Step 3: Add database constraints**

Set PostgreSQL `UniqueConstraint` or Django `unique=True` for service names and user emails, `CheckConstraint(price__gte=0)`, and choices for role/status/stage.

- [ ] **Step 4: Register admin models**

Expose search and filtering for profiles, vehicles, service packages, bookings, and settings in Django admin.

- [ ] **Step 5: Add seed command**

Create `python manage.py seed_demo --admin-email ... --admin-password ...`. Seed only service packages and one admin account, never customer bookings or passwords in source code.

- [ ] **Step 6: Run migrations and model tests**

Run: `python manage.py makemigrations services`
Run: `python manage.py migrate`
Run: `python manage.py test services.tests.test_models -v 2`

### Task 3: Authentication and Customer Profile APIs

**Files:**
- Create: `services/serializers.py`
- Create: `services/permissions.py`
- Create: `services/views.py`
- Create: `services/urls.py`
- Test: `services/tests/test_auth.py`
- Test: `services/tests/test_profile.py`

**Interfaces:**
- `POST /api/auth/register/` creates a customer and returns profile data.
- `POST /api/auth/login/` returns access and refresh JWT values.
- `POST /api/auth/token/refresh/` returns a refreshed access token.
- `POST /api/auth/logout/` blacklists the refresh token.
- `GET/PATCH /api/auth/me/` returns or updates the signed-in customer.
- `GET/PATCH /api/profile/me/` returns or updates profile data.

- [ ] **Step 1: Write authentication and profile failing tests**

Test registration success, duplicate email rejection, login success, blocked account rejection, token refresh, logout, current-user data, self profile update, and another profile cannot be addressed.

- [ ] **Step 2: Implement serializers**

Implement `RegisterSerializer`, `LoginSerializer`-compatible Simple JWT views or a custom login serializer, and `CustomerProfileSerializer` with nested name/email/phone/address fields.

- [ ] **Step 3: Implement token views and permissions**

Use `JWTAuthentication`. Return `401` for missing/invalid credentials. Implement `IsCustomerOrAdmin`, `IsOwnerOrAdmin`, and blocked-user checks.

- [ ] **Step 4: Implement profile create/update**

Create profile automatically after user creation through a Django signal or explicit registration service function. Ensure email is read-only after account creation.

- [ ] **Step 5: Run authentication tests**

Run: `python manage.py test services.tests.test_auth services.tests.test_profile -v 2`

### Task 4: Service Package CRUD APIs

**Files:**
- Modify: `services/serializers.py`
- Modify: `services/permissions.py`
- Modify: `services/views.py`
- Modify: `services/urls.py`
- Test: `services/tests/test_services_api.py`

**Interfaces:**
- Public `GET /api/services/` returns active packages only.
- Admin `POST /api/services/`, `GET/PATCH/DELETE /api/services/{id}/`.

- [ ] **Step 1: Write service API failing tests**

Test public active service listing, inactive service excluded, admin create/update/delete, customer create/update/delete rejected, negative price rejected, and duplicate name rejected.

- [ ] **Step 2: Implement service serializers and viewsets**

Expose `id`, `name`, `category`, `price`, `duration`, `description`, `active`, `created_at`, `updated_at`. Public list only filters `active=True`; object/detail routes require admin permission for writes.

- [ ] **Step 3: Run service tests**

Run: `python manage.py test services.tests.test_services_api -v 2`

### Task 5: Vehicle and Booking CRUD APIs

**Files:**
- Modify: `services/serializers.py`
- Modify: `services/views.py`
- Modify: `services/urls.py`
- Test: `services/tests/test_bookings_api.py`

**Interfaces:**
- Customer `POST /api/bookings/` creates a booking.
- Customer `GET /api/bookings/me/` returns only owned bookings.
- Customer `GET/PATCH/DELETE /api/bookings/{id}/` only for an owned booking, while stage changes remain admin-only.
- Admin `GET/PATCH/DELETE /api/bookings/` manages all bookings.
- Admin `PATCH /api/bookings/{id}/` may update stage and notes.

- [ ] **Step 1: Write booking failing tests**

Test create booking for signed-in customer, no guest booking, customer sees only own bookings, customer cannot view/modify another booking, customer cannot change stage, blocked customer rejected, admin stage progression, invalid stage rejected, and delete behavior.

- [ ] **Step 2: Implement vehicle resolution**

Create or reuse a `Vehicle` by normalized registration number and signed-in customer. Return validation errors for another customer's vehicle registration.

- [ ] **Step 3: Implement booking validation**

Reject inactive or missing service packages, past dates, empty notes, and unauthorized stage updates. Generate the unique `BK-` reference before save.

- [ ] **Step 4: Implement dashboard endpoint**

`GET /api/dashboard/me/` returns booking totals, active count, completed count, and recent bookings. It uses only the signed-in customer's bookings.

- [ ] **Step 5: Run booking tests**

Run: `python manage.py test services.tests.test_bookings_api -v 2`

### Task 6: Admin User and Settings APIs

**Files:**
- Modify: `services/serializers.py`
- Modify: `services/views.py`
- Modify: `services/urls.py`
- Test: `services/tests/test_admin_api.py`

**Interfaces:**
- Admin `GET/POST/PATCH/DELETE /api/users/` and `/api/users/{id}/`.
- Admin `GET/PATCH /api/settings/`.
- Admin `GET /api/dashboard/admin/` returns booking/service/user totals and stage counts.

- [ ] **Step 1: Write admin failing tests**

Test customer denied for all admin endpoints, admin list/create/update/block/delete users, settings update, singleton settings behavior, and dashboard aggregates.

- [ ] **Step 2: Implement admin user CRUD**

Use Django `User` and `CustomerProfile` together in serializers. Support role and active status updates without allowing password exposure.

- [ ] **Step 3: Implement settings singleton**

Use one `SiteSetting` row. Reject missing/invalid addresses, support-email values, and settings deletion.

- [ ] **Step 4: Implement admin dashboard**

Aggregate totals directly from the PostgreSQL database and return JSON counters.

- [ ] **Step 5: Run admin tests**

Run: `python manage.py test services.tests.test_admin_api -v 2`

### Task 7: Replace localStorage Data Flows with API Client

**Files:**
- Create: `js/api-client.js`
- Modify: `js/main.js`
- Modify: `js/login.js`
- Modify: `js/alert.js`
- Modify: `js/services.js`
- Modify: `js/profile.js`
- Modify: `js/admin.js`
- Modify: `html/login.html`
- Modify: `html/register.html`
- Modify: `html/services.html`
- Modify: `html/booking.html`
- Modify: `html/profile.html`
- Modify: `html/home.html`

**Interfaces:**
- `apiRequest(path, options)` in `js/api-client.js` adds bearer authorization, refreshes access token once, and redirects on authentication failure.
- `getCurrentUser()`, `login()`, `register()`, `logout()` are the public authentication helpers.
- Existing HTML element IDs remain unchanged unless a test identifies an inaccessible or missing control.

- [ ] **Step 1: Write frontend contract tests**

Add static tests that assert the existing HTML files load `js/api-client.js`, and that business-key strings `bms_admin_bookings`, `bms_admin_services`, `bms_admin_users`, `bms_admin_settings`, and `bms_current_user` are absent from application JavaScript.

- [ ] **Step 2: Implement API client**

Create `js/api-client.js` with fetch wrappers, token storage outside business data, refresh handling, JSON error handling, and HTTP `401/403` handling.

- [ ] **Step 3: Integrate authentication**

Replace `js/login.js` demo credential checks with register/login API calls. Redirect customers to profile and admins to home. Remove the `sessionStorage` admin gate in `html/home.html`.

- [ ] **Step 4: Integrate booking and profile**

Load active services into booking/select controls, create bookings through `POST /api/bookings/`, and load profile/bookings through profile APIs.

- [ ] **Step 5: Integrate services and admin**

Load public services from `/api/services/`; replace admin localStorage reads/writes with the matching API CRUD endpoints and role-protected dashboard calls.

- [ ] **Step 6: Run frontend contract tests and Django checks**

Run: `python manage.py test services.tests.test_frontend_contract -v 2`
Run: `python manage.py check`

### Task 8: Complete Professional Responsive UI Refresh

**Files:**
- Modify: `css/base.css`
- Modify: `css/index.css`
- Modify: `css/booking.css`
- Modify: `css/services.css`
- Modify: `css/profile.css`
- Modify: `css/login.css`
- Modify: `css/admin.css`
- Modify: `css/forms.css`
- Modify: `css/navbar.css`
- Modify: `css/footer.css`
- Modify relevant HTML pages for loading, empty, error, and success regions

**Interfaces:**
- Existing page sections retain their content and actions.
- Shared classes keep typography, surfaces, focus, status, and button behavior consistent.

- [ ] **Step 1: Add UI regression test coverage**

Write static assertions for exactly one main content landmark per page, no duplicate page IDs, and required form `label for` associations.

- [ ] **Step 2: Establish the shared visual system**

Extend `css/base.css` with accessible focus styles, consistent surface, border, status, elevation, and spacing tokens.

- [ ] **Step 3: Refine public pages**

Improve homepage hierarchy, booking form readability, service card filters, profile table states, and authentication split/centered layouts at desktop and mobile widths.

- [ ] **Step 4: Refine admin pages**

Improve admin KPIs, tabs, table overflow behavior, CRUD modals, feedback toasts, and responsive navigation.

- [ ] **Step 5: Verify layout**

Start Django and check Home, Services, Booking, Login, Register, Profile, and Admin at 1440px, 768px, and 390px widths. Correct horizontal overflow and unreachable controls.

### Task 9: Add Integration and Browser Smoke Tests

**Files:**
- Create: `services/tests/test_frontend_contract.py`
- Create: `services/tests/test_integration.py`
- Create: `tests/test_browser_flows.py` if Playwright is available
- Modify: `requirements.txt`

**Interfaces:**
- Django test client exercises API flow end to end.
- Browser smoke tests cover customer and admin flows without assuming fixed random IDs.

- [ ] **Step 1: Add end-to-end API integration test**

Register customer, log in, create a vehicle booking, verify profile dashboard, then log in as admin and complete stage progression.

- [ ] **Step 2: Add browser smoke tests when tooling is available**

Test home navigation, service filtering, booking creation, login, profile history, admin login, service CRUD, booking stage update, settings update, and logout.

- [ ] **Step 3: Run all tests**

Run: `python manage.py test -v 2`
Expected: all model, API, permission, frontend contract, and integration tests pass.

### Task 10: PostgreSQL Setup and Project Documentation

**Files:**
- Create: `.env.example`
- Modify: `README.md`
- Create: `docs/postgresql-setup.md`
- Modify: `.gitignore`

**Interfaces:**
- One documented local setup path for PostgreSQL on Windows.
- One documented production environment path for PostgreSQL.
- One documented seed/migration path.

- [ ] **Step 1: Document PostgreSQL setup**

Record PostgreSQL database creation, role creation, environment variables, migration commands, seed command, and development server command.

- [ ] **Step 2: Document API and auth**

Record the public and admin endpoint groups, JWT login flow, refresh behavior, and role permissions.

- [ ] **Step 3: Add startup verification command**

Verify database connectivity with `python manage.py check --database default` and migrations with `python manage.py showmigrations`.

- [ ] **Step 4: Final verification**

Run migrations, tests, Django checks, and start the server. Confirm PostgreSQL connection and visit `/api/health/` plus the public homepage.
