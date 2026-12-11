from rest_framework.permissions import BasePermission

from .models import CustomerProfile


class IsActiveUser(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        try:
            profile = request.user.customer_profile
        except CustomerProfile.DoesNotExist:
            return False
        return profile.status == CustomerProfile.Status.ACTIVE


class IsAdminUser(IsActiveUser):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = request.user.customer_profile
        return request.user.is_staff or profile.role == CustomerProfile.Role.ADMIN


class IsOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        try:
            profile = request.user.customer_profile
        except CustomerProfile.DoesNotExist:
            return False
        if profile.status != CustomerProfile.Status.ACTIVE:
            return False
        if request.user.is_staff or profile.role == CustomerProfile.Role.ADMIN:
            return True
        if hasattr(obj, "customer"):
            return obj.customer_id == profile.id
        return getattr(obj, "id", None) == profile.id
