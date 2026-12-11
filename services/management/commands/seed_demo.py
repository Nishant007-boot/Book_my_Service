from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

from services.models import CustomerProfile, ServicePackage, SiteSetting


class Command(BaseCommand):
    help = "Seed one admin account and the default service packages."

    def add_arguments(self, parser):
        parser.add_argument("--admin-email", required=True)
        parser.add_argument("--admin-password", required=True)

    def handle(self, *args, **options):
        email = options["admin_email"].strip().lower()
        password = options["admin_password"]
        if not email or not password:
            raise CommandError("Admin email and password are required.")

        user, created = User.objects.get_or_create(
            username=email,
            defaults={
                "email": email,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        user.email = email
        user.is_staff = True
        user.is_superuser = True
        user.set_password(password)
        user.save()
        profile, _ = CustomerProfile.objects.get_or_create(
            user=user,
            defaults={"role": "admin", "status": "active"},
        )
        profile.role = "admin"
        profile.status = "active"
        profile.save()

        packages = [
            ("Basic Car Service", "Car Care", "2499.00", "3 Hours", "Engine oil, oil filter, air filter cleaning, wash."),
            ("Comprehensive Car Care", "Car Care", "4499.00", "5 Hours", "Synthetic oil, all filters, brake cleaning, OBD-II scan."),
            ("AC Service & Gas Refill", "AC & Diagnostics", "1899.00", "2 Hours", "AC gas top-up, condenser wash, vent test."),
            ("Standard Bike Service", "Bike & Scooter", "799.00", "90 Mins", "Oil change, chain lube, brake tune-up, foam wash."),
            ("Engine & Brake Diagnostics", "AC & Diagnostics", "1299.00", "2 Hours", "ECU fault scan, brake and suspension check."),
            ("Deep Spa & Ceramic Polish", "Car Care", "2999.00", "4 Hours", "Interior sanitization, 3-step rubbing and wax."),
        ]
        for name, category, price, duration, description in packages:
            ServicePackage.objects.update_or_create(
                name=name,
                defaults={
                    "category": category,
                    "price": price,
                    "duration": duration,
                    "description": description,
                    "active": True,
                },
            )
        SiteSetting.load()

        action = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(f"{action} admin {email} and seeded service packages."))
