from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BookingViewSet,
    CurrentUserView,
    CustomerDashboardView,
    LoginView,
    LogoutView,
    ProfileView,
    RefreshView,
    RegisterView,
    ServicePackageViewSet,
)

router = DefaultRouter()
router.register("services", ServicePackageViewSet, basename="service")
router.register("bookings", BookingViewSet, basename="booking")


urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/token/refresh/", RefreshView.as_view()),
    path("auth/logout/", LogoutView.as_view()),
    path("auth/me/", CurrentUserView.as_view()),
    path("profile/me/", ProfileView.as_view()),
    path("dashboard/me/", CustomerDashboardView.as_view()),
]

urlpatterns += router.urls
