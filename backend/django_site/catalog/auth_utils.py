from django.conf import settings

ROLE_CLIENT = "cliente"
ROLE_OPERATOR = "operador"
ROLE_MANAGER = "gestor"
ROLE_ADMIN = "admin"


def normalize_role_name(name: str) -> str:
    return (name or "").strip().lower()


def get_user_roles(user) -> list[str]:
    if not user or not user.is_authenticated:
        return []

    roles = {
        normalize_role_name(group.name)
        for group in user.groups.all()
        if normalize_role_name(group.name)
    }

    if user.is_staff or user.is_superuser:
        roles.add(ROLE_ADMIN)
    if not roles:
        roles.add(ROLE_CLIENT)

    return sorted(roles)


def user_has_any_role(user, roles: list[str] | tuple[str, ...] | set[str]) -> bool:
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    normalized = {normalize_role_name(role) for role in roles}
    user_roles = set(get_user_roles(user))
    return bool(user_roles.intersection(normalized))


def serialize_auth_user(user) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "is_staff": bool(user.is_staff),
        "roles": get_user_roles(user),
    }


def _cookie_secure() -> bool:
    return bool(getattr(settings, "AUTH_REFRESH_COOKIE_SECURE", True))


def _cookie_samesite() -> str:
    return getattr(settings, "AUTH_REFRESH_COOKIE_SAMESITE", "Lax")


def set_refresh_cookie(response, refresh_token: str) -> None:
    response.set_cookie(
        key=getattr(settings, "AUTH_REFRESH_COOKIE_NAME", "refresh_token"),
        value=refresh_token,
        max_age=getattr(settings, "AUTH_REFRESH_COOKIE_MAX_AGE", 7 * 24 * 3600),
        httponly=True,
        secure=_cookie_secure(),
        samesite=_cookie_samesite(),
        path=getattr(settings, "AUTH_REFRESH_COOKIE_PATH", "/api/auth/"),
    )


def clear_refresh_cookie(response) -> None:
    response.delete_cookie(
        key=getattr(settings, "AUTH_REFRESH_COOKIE_NAME", "refresh_token"),
        path=getattr(settings, "AUTH_REFRESH_COOKIE_PATH", "/api/auth/"),
        samesite=_cookie_samesite(),
    )
