# Book My Service

Book My Service is a vehicle service booking application for customers and workshop administrators. It includes customer registration, profile management, service catalog browsing, booking creation, status tracking, and admin CRUD workflows.

## Stack

- Python 3.14
- Django 6
- Django REST Framework
- Simple JWT
- PostgreSQL 18
- Bootstrap 5
- Playwright browser smoke tests

## Local setup

1. Create the PostgreSQL database and set environment variables from `.env.example`.
2. Create a virtual environment and install dependencies:

```powershell
python -m venv .venv
.\\.venv\\Scripts\\python.exe -m pip install -r requirements.txt
```

3. Set the required environment variables in PowerShell:

```powershell
$env:DJANGO_DB_NAME="book_my_service"
$env:DJANGO_DB_USER="postgres"
$env:DJANGO_DB_PASSWORD="<local-postgresql-password>"
$env:DJANGO_DB_HOST="127.0.0.1"
$env:DJANGO_DB_PORT="5432"
```

4. Apply migrations and seed a local admin account:

```powershell
.\\.venv\\Scripts\\python.exe manage.py migrate
.\\.venv\\Scripts\\python.exe manage.py seed_demo --admin-email admin@example.com --admin-password <strong-local-password>
```

5. Start the application:

```powershell
.\\.venv\\Scripts\\python.exe manage.py runserver 127.0.0.1:8000
```

Open `http://127.0.0.1:8000/html/index.html`.

## API groups

- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `POST /api/auth/token/refresh/`
- `POST /api/auth/logout/`
- `GET/PATCH /api/auth/me/`
- `GET/PATCH /api/profile/me/`
- `GET /api/services/`
- `GET/POST/PATCH/DELETE /api/bookings/`
- `GET /api/bookings/me/`
- `GET /api/dashboard/me/`
- Admin: `/api/users/`, `/api/settings/`, `/api/dashboard/admin/`

JWT access tokens are sent with `Authorization: Bearer <token>`. Refresh tokens can be rotated and blacklisted through the auth endpoints.

## Verification

```powershell
.\\.venv\\Scripts\\python.exe manage.py check --database default
.\\.venv\\Scripts\\python.exe manage.py showmigrations
.\\.venv\\Scripts\\python.exe manage.py test -v 2
.\\.venv\\Scripts\\python.exe tests/test_browser_flows.py
```

Install the browser runtime once:

```powershell
.\\.venv\\Scripts\\python.exe -m playwright install chromium
```

See [PostgreSQL setup](docs/postgresql-setup.md) for database creation details.

## Vercel deployment

Set these environment variables in the Vercel project:

- `DATABASE_URL`: A PostgreSQL connection URL with SSL enabled.
- `DJANGO_SECRET_KEY`: A long random secret.
- `DJANGO_DEBUG=false`
- `DJANGO_ALLOWED_HOSTS`: Your Vercel domain and custom domain, or `.vercel.app`.
- `DJANGO_CORS_ALLOWED_ORIGINS`: The deployed frontend origin.

Deploy the repository with `vercel --prod`. Run migrations against the deployed database once:

```powershell
vercel env pull .env.production
$env:DATABASE_URL=(Get-Content .env.production | Where-Object { $_ -match '^DATABASE_URL=' }).Split('=',2)[1]
python manage.py migrate
python manage.py seed_demo --admin-email admin@example.com --admin-password "<strong-password>"
```
