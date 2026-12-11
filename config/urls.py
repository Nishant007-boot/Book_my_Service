"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve
from django.views.generic import TemplateView


def health(request):
    return JsonResponse({"status": "ok"})


html_pages = [
    ("index", "html/index.html"),
    ("home", "html/home.html"),
    ("services", "html/services.html"),
    ("booking", "html/booking.html"),
    ("profile", "html/profile.html"),
    ("login", "html/login.html"),
    ("register", "html/register.html"),
    ("about", "html/about.html"),
    ("help", "html/help.html"),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health),
    path("api/", include("services.urls")),
    path("", TemplateView.as_view(template_name="html/index.html"), name="home"),
]

urlpatterns += [
    path(
        f"html/{name}.html",
        TemplateView.as_view(template_name=template),
        name=f"page-{name}",
    )
    for name, template in html_pages
]

if settings.DEBUG:
    urlpatterns += [
        re_path(r"^css/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "css"}),
        re_path(r"^js/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "js"}),
        re_path(r"^Assets/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "Assets"}),
    ]
