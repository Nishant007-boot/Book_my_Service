from django.contrib import admin

from .models import Booking, CustomerProfile, ServicePackage, SiteSetting, Vehicle


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "status", "phone")
    list_filter = ("role", "status")
    search_fields = ("user__email", "user__first_name", "phone")


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("registration_number", "make_name", "model_year", "customer")
    search_fields = ("registration_number", "make_name", "customer__user__email")


@admin.register(ServicePackage)
class ServicePackageAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "duration", "active")
    list_filter = ("category", "active")
    search_fields = ("name", "description")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("reference", "customer", "vehicle", "service", "requested_date", "stage")
    list_filter = ("stage", "service")
    search_fields = ("reference", "customer__user__email", "vehicle__registration_number")


@admin.register(SiteSetting)
class SiteSettingAdmin(admin.ModelAdmin):
    list_display = ("station_name", "support_email", "bookings_open", "maintenance_mode")

# Register your models here.
