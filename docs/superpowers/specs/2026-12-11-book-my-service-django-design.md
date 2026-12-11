# Book My Service Django REST API Design

## Intent and Why

Replace the current browser-only prototype with a persistent, multi-user Django application. The design keeps the existing professional-looking customer and admin pages while replacing `localStorage` demo behavior with authenticated REST APIs backed by PostgreSQL.

## Goals

- Preserve the existing Home, Services, Booking, Profile, Help, About, Login, Registration, and Admin use cases.
- Use Django, Django REST Framework, PostgreSQL, and token authentication.
- Provide CRUD operations for users, services, bookings, and site settings.
- Restrict customer data and customer booking actions to the signed-in customer.
- Restrict admin actions and admin-only status updates to users with the Admin role.
- Modernize the full UI and make desktop, tablet, and mobile layouts consistent.
- Cover customer, service, booking, authentication, authorization, and PostgreSQL integration behavior with tests.

## Non-Goals

- Payment gateway integration.
- SMS/email delivery.
- Real-time workshop GPS or live technician tracking.
- Native mobile applications.
- Migrating every third-party CDN asset to a local package.

## Anti-Goals

- Do not retain business state in `localStorage` as the source of truth.
- Do not expose customer or admin CRUD through unauthenticated endpoints.
- Do not use the current admin `sessionStorage` gate as the authorization mechanism.
- Do not leave hard-coded demo bookings or credentials as the production login system.
- Do not change URLs or page names unnecessarily.

## Constraints

- Build on the existing static HTML/CSS/JavaScript pages.
- Run locally on Windows and use PostgreSQL as the persistent database.
- Use a compatible Django and Django REST Framework version on Python 3.14.
- Preserve Bootstrap and Font Awesome-based styling where practical.
- Keep API base paths and page routes predictable.

## Approaches Considered

1. **Django REST API + existing static frontend (selected).**
   - Reuses the existing pages and scripts.
   - Django serves static assets and HTML entry pages.
   - JavaScript calls DRF endpoints for authentication and CRUD.
   - Tradeoff: JavaScript and API contracts must be coordinated.

2. **Full Django server-rendered templates.**
   - Strongest Django integration and easier server-side authorization.
   - Tradeoff: every page and existing interaction would need to be rewritten, with a much larger migration risk.

3. **Static frontend with SQLite or no backend.**
   - Fastest for a demo.
   - Tradeoff: fails the PostgreSQL persistence, security, and real CRUD requirements.

The selected approach minimizes UI and behavioral regression while satisfying backend and database requirements.

## Architecture

Create a Django project in the repository root with a `config/` project package and a `services/` application. The existing `html/`, `css/`, `js/`, and `Assets/` folders remain valid static asset locations.

### Settings

- Load database credentials and secret configuration from environment variables.
- Configure `DJANGO_DB_NAME`, `DJANGO_DB_USER`, `DJANGO_DB_PASSWORD`, `DJANGO_DB_HOST`, and `DJANGO_DB_PORT`.
- Configure Django static-file discovery for the existing asset folders.
- Use PostgreSQL in normal development and testing; SQLite is only an explicitly temporary fallback for environments where PostgreSQL is unavailable.
- Configure allowed hosts and CORS settings for local and deployed origins.
- Run Django development server on `http://127.0.0.1:8000`.

### Authentication

Use the Django user model with `djangorestframework-simplejwt` for access and refresh tokens.

The frontend stores tokens in memory and secure HTTP-only cookies if same-origin cookie authentication is selected in implementation. Local storage must not be used for credentials or authentication state.

API authentication endpoints:

- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `POST /api/auth/token/refresh/`
- `POST /api/auth/logout/`
- `GET /api/auth/me/`
- `PATCH /api/auth/me/`

The existing default admin credentials are removed. A development superuser is seeded separately through environment-provided setup instructions.

### Data Models

`CustomerProfile`

- One-to-one relation to Django `User`.
- Public display name and optional phone/address fields.
- Role represented by Django `is_staff` or an explicit role field: `customer` or `admin`.
- Status represented by active/block fields.

`ServicePackage`

- Name
- Category
- Price
- Duration
- Description
- Active availability
- Created/updated timestamps

`Vehicle`

- Customer owner
- Registration number
- Make/name
- Model year
- Created/updated timestamps

`Booking`

- Public booking reference
- Customer
- Vehicle
- Service package
- Requested date
- Notes
- Stage: `checking`, `servicing`, `finishing`, `completed`
- Created/updated timestamps

`SiteSetting`

- Station name
- Address
- Support email
- Bookings open
- Maintenance mode
- Single-row singleton behavior

PostgreSQL constraints ensure unique user emails, unique vehicle registration numbers per owner, unique service names, valid positive prices, valid date values, and valid stage choices.

### API Resources

- `GET/POST /api/services/`
- `GET/PATCH/DELETE /api/services/{id}/`
- `GET/POST /api/bookings/`
- `GET/PATCH/DELETE /api/bookings/{id}/`
- `GET/PATCH /api/profile/me/`
- `GET/POST/PATCH/DELETE /api/users/` for admin user management
- `GET/PATCH /api/settings/`

Additional customer convenience endpoints:

- `GET /api/bookings/me/`
- `GET /api/dashboard/me/`
- `GET /api/dashboard/admin/`

DRF viewsets and serializer validation provide create, retrieve, update, and delete operations. Permission classes enforce:

- Customer registration and authentication are public only where intended.
- Customers can read/update only their own profile.
- Customers can create bookings and read/cancel or delete only their own eligible bookings.
- Only admins can create/update/delete services, manage users, change settings, and update booking stages.
- Booking stage updates cannot be changed by customers.

## Frontend Integration

Move `/html/*.html` entry pages under Django static or template routing while keeping their existing URLs:

- `/`
- `/html/index.html`
- `/html/services.html`
- `/html/booking.html`
- `/html/profile.html`
- `/html/login.html`
- `/html/register.html`
- `/html/about.html`
- `/html/help.html`
- `/html/home.html` as the admin panel

Django serves the static HTML initially. JavaScript API modules replace `localStorage` access:

- Registration and login call auth endpoints.
- Booking form loads active services and creates a booking through the API.
- Profile loads the signed-in profile and that customer's bookings.
- Admin loads dashboard data and performs service, booking, user, and settings CRUD.
- Services page loads active service packages from the API.
- Logout removes the authenticated session and redirects.

Current demo keys such as `bms_admin_bookings`, `bms_admin_services`, `bms_admin_users`, `bms_admin_settings`, and `bms_current_user` are removed from application business logic.

## Professional UI Requirements

- Add a consistent shell and visible loading, success, warning, error, and empty states.
- Keep navigation responsive and synchronize authentication state.
- Improve booking validation and disable submission with visible feedback.
- Ensure tables have mobile-safe layouts and useful empty states.
- Preserve accessible labels, keyboard focus states, modal focus behavior, and status contrast.
- Verify at desktop and mobile widths and correct any overflow or clipped content.
- Do not introduce dark patterns or unrelated marketing claims.

## Testing

Minimum test suites:

- Django model validation and CRUD behavior.
- DRF authentication, registration, token refresh, logout, and role checks.
- Customer cannot read or modify another customer's profile or booking.
- Admin can perform service, booking, user, and settings CRUD.
- Booking stage transitions and customer filtering.
- Service page active-only behavior.
- Admin dashboard aggregates.
- Frontend browser flows for login, registration, booking, profile, service filtering, admin CRUD, and logout.
- Database migrations from empty PostgreSQL database.
- Mobile/desktop smoke tests for every public and authenticated page.

## Migration and Seed Data

No browser `localStorage` data can be relied on. Add an explicit seed command for development only:

- Create an admin account.
- Create representative service packages.
- Create no production customer bookings.

Document PostgreSQL setup and required environment variables in `README.md` and `.env.example`.

## Remaining Builder Decisions

- The implementation may use JWT cookie or bearer-token authentication based on browser compatibility and security requirements.
- The exact Bootstrap/JavaScript split remains free to use existing assets and a small API client module.
- PostgreSQL test database naming and local Windows credentials remain environment-specific.
