import logging

from django.conf import settings
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .auth_utils import clear_refresh_cookie, serialize_auth_user, set_refresh_cookie

logger = logging.getLogger("catalog.auth")


class EcommerceTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = serialize_auth_user(self.user)
        return data


class EcommerceTokenObtainPairView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = EcommerceTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_login"

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code != status.HTTP_200_OK:
            return response

        refresh = response.data.get("refresh")
        if refresh:
            set_refresh_cookie(response, refresh)
            response.data.pop("refresh", None)
        response.data["detail"] = "Login realizado com sucesso."
        return response


class EcommerceTokenRefreshView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_refresh"

    def post(self, request):
        cookie_name = getattr(settings, "AUTH_REFRESH_COOKIE_NAME", "refresh_token")
        raw_refresh = request.COOKIES.get(cookie_name) or request.data.get("refresh")
        if not raw_refresh:
            return Response(
                {"detail": "Sessao expirada. Faca login novamente."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, InvalidToken, serializers.ValidationError):
            return Response(
                {"detail": "Sessao expirada. Faca login novamente."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        payload = serializer.validated_data
        response = Response(
            {
                "access": payload["access"],
                "detail": "Sessao renovada com sucesso.",
            },
            status=status.HTTP_200_OK,
        )
        next_refresh = payload.get("refresh")
        if next_refresh:
            set_refresh_cookie(response, next_refresh)
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cookie_name = getattr(settings, "AUTH_REFRESH_COOKIE_NAME", "refresh_token")
        raw_refresh = request.COOKIES.get(cookie_name) or request.data.get("refresh")
        if raw_refresh:
            try:
                RefreshToken(raw_refresh).blacklist()
            except TokenError:
                logger.warning("auth.logout.invalid_refresh_token")

        response = Response(
            {"detail": "Logout realizado com sucesso."},
            status=status.HTTP_200_OK,
        )
        clear_refresh_cookie(response)
        return response


class AuthMeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serialize_auth_user(request.user), status=status.HTTP_200_OK)
