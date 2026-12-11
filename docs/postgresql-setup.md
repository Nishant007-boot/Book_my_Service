# PostgreSQL Setup for Book My Service

## Windows local setup

PostgreSQL 18 or another supported PostgreSQL installation can provide the local database.

Create the database using `psql`:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "CREATE DATABASE book_my_service;"
```

Set environment variables in the terminal used to run Django:

```powershell
$env:DJANGO_DB_NAME="book_my_service"
$env:DJANGO_DB_USER="postgres"
$env:DJANGO_DB_PASSWORD="<your-postgresql-password>"
$env:DJANGO_DB_HOST="127.0.0.1"
$env:DJANGO_DB_PORT="5432"
$env:DJANGO_SECRET_KEY="<long-random-secret>"
$env:DJANGO_DEBUG="true"
```

Do not commit `.env` or real database credentials.

## Migrate and seed

```powershell
.\\.venv\\Scripts\\python.exe manage.py migrate
.\\.venv\\Scripts\\python.exe manage.py seed_demo --admin-email admin@example.com --admin-password <strong-local-password>
```

The seed command creates or updates one admin account and the default service packages. It does not create demo customer bookings.

## Verify

```powershell
.\\.venv\\Scripts\\python.exe manage.py check --database default
.\\.venv\\Scripts\\python.exe manage.py showmigrations
.\\.venv\\Scripts\\python.exe manage.py test -v 2
.\\.venv\\Scripts\\python.exe manage.py runserver 127.0.0.1:8000
```

Confirm:

- `http://127.0.0.1:8000/api/health/` returns `{"status":"ok"}`
- `http://127.0.0.1:8000/html/index.html` shows the public homepage
- `http://127.0.0.1:8000/html/login.html` signs in a real customer or admin

## Production

Set `DJANGO_DEBUG=false`, a strong `DJANGO_SECRET_KEY`, exact allowed hosts, exact CORS origins, and PostgreSQL credentials through the deployment environment. Use a managed PostgreSQL service or a secured private database host. Run migrations and static collection during deployment.
