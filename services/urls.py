from django.urls import path

from .views import (
    CurrentUserView,
    LoginView,
    LogoutView,
    ProfileView,
    RefreshView,
    RegisterView,
)


urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/token/refresh/", RefreshView.as_view()),
    path("auth/logout/", LogoutView.as_view()),
    path("auth/me/", CurrentUserView.as_view()),
    path("profile/me/", ProfileView.as_view()),
]
