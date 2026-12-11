from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import RetrieveUpdateAPIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.exceptions import TokenError

from .models import CustomerProfile
from .permissions import IsActiveUser, IsAdminUser, IsOwnerOrAdmin
from .serializers import (
    AdminUserSerializer,
    BookingSerializer,
    CustomerProfileSerializer,
    RegisterSerializer,
    ServicePackageSerializer,
    SiteSettingSerializer,
)
from .models import Booking, ServicePackage
from .models import SiteSetting
from rest_framework.decorators import action


class ServicePackageViewSet(viewsets.ModelViewSet):
    queryset = ServicePackage.objects.all()
    serializer_class = ServicePackageSerializer

    def get_queryset(self):
        profile = getattr(self.request.user, "customer_profile", None)
        is_admin = self.request.user.is_authenticated and (
            self.request.user.is_staff
            or (profile and profile.role == CustomerProfile.Role.ADMIN)
        )
        if self.action in {"list", "retrieve"} and not is_admin:
            return ServicePackage.objects.filter(active=True)
        return ServicePackage.objects.all()

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return (AllowAny(),)
        return (IsAdminUser(),)


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer

    def get_queryset(self):
        profile = getattr(self.request.user, "customer_profile", None)
        if self.request.user.is_authenticated and (
            self.request.user.is_staff
            or (profile and profile.role == CustomerProfile.Role.ADMIN)
        ):
            return Booking.objects.select_related(
                "customer__user",
                "vehicle",
                "service",
            ).all()
        if profile:
            return Booking.objects.select_related(
                "customer__user",
                "vehicle",
                "service",
            ).filter(customer=profile)
        return Booking.objects.none()

    def get_permissions(self):
        if self.action == "list":
            return (IsAdminUser(),)
        if self.action == "create":
            return (IsAuthenticated(),)
        return (IsAuthenticated(), IsOwnerOrAdmin())

    def perform_create(self, serializer):
        profile = self.request.user.customer_profile
        if profile.status != CustomerProfile.Status.ACTIVE:
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied("Your account is currently blocked.")
        serializer.save()

    @action(detail=False, methods=["get"], url_path="me")
    def me(self, request):
        profile = request.user.customer_profile
        bookings = self.get_queryset().filter(customer=profile)
        serializer = self.get_serializer(bookings, many=True)
        return Response(serializer.data)


class CustomerDashboardView(APIView):
    permission_classes = (IsActiveUser,)

    def get(self, request):
        profile = request.user.customer_profile
        bookings = Booking.objects.filter(customer=profile)
        total = bookings.count()
        active = bookings.exclude(stage=Booking.Stage.COMPLETED).count()
        completed = bookings.filter(stage=Booking.Stage.COMPLETED).count()
        recent = BookingSerializer(
            bookings.order_by("-created_at")[:5],
            many=True,
            context={"request": request},
        ).data
        return Response(
            {
                "total": total,
                "active": active,
                "completed": completed,
                "recent": recent,
            }
        )


class AdminUserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("customer_profile").all()
    serializer_class = AdminUserSerializer
    permission_classes = (IsAdminUser,)


class SiteSettingView(RetrieveUpdateAPIView):
    serializer_class = SiteSettingSerializer
    permission_classes = (IsAdminUser,)

    def get_object(self):
        return SiteSetting.load()


class AdminDashboardView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        bookings = Booking.objects.all()
        return Response(
            {
                "total_bookings": bookings.count(),
                "active_bookings": bookings.exclude(
                    stage=Booking.Stage.COMPLETED
                ).count(),
                "completed_bookings": bookings.filter(
                    stage=Booking.Stage.COMPLETED
                ).count(),
                "total_services": ServicePackage.objects.count(),
                "total_users": User.objects.count(),
                "stage_counts": {
                    stage: bookings.filter(stage=stage).count()
                    for stage in (
                        Booking.Stage.CHECKING,
                        Booking.Stage.SERVICING,
                        Booking.Stage.FINISHING,
                        Booking.Stage.COMPLETED,
                    )
                },
            }
        )


class RegisterView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": CustomerProfileSerializer(user.customer_profile).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        user = authenticate(request, username=email, password=password)

        if user is None:
            try:
                existing = User.objects.get(email__iexact=email)
            except User.DoesNotExist:
                existing = None
            if existing is not None:
                user = authenticate(request, username=existing.username, password=password)

        if user is None:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        profile = getattr(user, "customer_profile", None)
        if profile is not None and profile.status == CustomerProfile.Status.BLOCKED:
            return Response(
                {"detail": "Your account is currently blocked."},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": CustomerProfileSerializer(profile).data if profile else None,
            }
        )


class RefreshView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        raw_refresh = str(request.data.get("refresh", ""))
        try:
            token = RefreshToken(raw_refresh)
            user = User.objects.select_related("customer_profile").get(
                pk=token.get("user_id")
            )
            if user.customer_profile.status == CustomerProfile.Status.BLOCKED:
                return Response(
                    {"detail": "Your account is currently blocked."},
                    status=status.HTTP_403_FORBIDDEN,
                )
        except (User.DoesNotExist, TokenError, KeyError, ValueError):
            return Response(
                {"detail": "Invalid refresh token."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        serializer = TokenRefreshSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, ValidationError):
            return Response(
                {"detail": "Invalid refresh token."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(serializer.validated_data)


class LogoutView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh)
            token.blacklist()
        except (TokenError, ValidationError):
            return Response(
                {"detail": "Invalid refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"detail": "Logged out."})


class CurrentUserView(RetrieveUpdateAPIView):
    serializer_class = CustomerProfileSerializer
    permission_classes = (IsActiveUser,)

    def get_object(self):
        return self.request.user.customer_profile


class ProfileView(RetrieveUpdateAPIView):
    serializer_class = CustomerProfileSerializer
    permission_classes = (IsActiveUser,)

    def get_object(self):
        return self.request.user.customer_profile

# Create your views here.
