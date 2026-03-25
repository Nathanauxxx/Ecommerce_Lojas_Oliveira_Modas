import logging
import re
from collections.abc import Mapping, Sequence
from typing import Any

SENSITIVE_KEY_PATTERN = re.compile(
    r"(?i)\b(password|passwd|token|secret|authorization|card|cvv)\b"
)
BEARER_PATTERN = re.compile(r"(?i)bearer\s+[a-z0-9\-\._~\+/]+=*")


def _sanitize(value: Any):
    if isinstance(value, Mapping):
        sanitized = {}
        for key, item in value.items():
            key_str = str(key)
            if SENSITIVE_KEY_PATTERN.search(key_str):
                sanitized[key] = "***REDACTED***"
            else:
                sanitized[key] = _sanitize(item)
        return sanitized

    if isinstance(value, Sequence) and not isinstance(value, (str, bytes, bytearray)):
        return [_sanitize(item) for item in value]

    if isinstance(value, str):
        return BEARER_PATTERN.sub("Bearer ***REDACTED***", value)

    return value


def _before_send(event: dict[str, Any], hint: dict[str, Any]):
    del hint

    request_data = event.get("request")
    if isinstance(request_data, dict):
        for field in ("data", "headers", "cookies", "env"):
            if field in request_data:
                request_data[field] = _sanitize(request_data[field])

    user_data = event.get("user")
    if isinstance(user_data, dict):
        allowed_user = {}
        if user_data.get("id"):
            allowed_user["id"] = user_data["id"]
        if user_data.get("username"):
            allowed_user["username"] = user_data["username"]
        event["user"] = allowed_user

    for field in ("extra", "contexts", "breadcrumbs"):
        if field in event:
            event[field] = _sanitize(event[field])

    return event


def initialize_sentry(
    *,
    dsn: str,
    environment: str,
    release: str,
    traces_sample_rate: float,
    send_default_pii: bool,
    debug: bool,
) -> bool:
    if not dsn:
        return False

    try:
        import sentry_sdk
        from sentry_sdk.integrations.django import DjangoIntegration
    except Exception:
        logging.getLogger(__name__).warning(
            "Sentry DSN configured but sentry-sdk is not installed."
        )
        return False

    sentry_sdk.init(
        dsn=dsn,
        environment=environment or "development",
        release=release or None,
        integrations=[DjangoIntegration()],
        traces_sample_rate=max(0.0, min(traces_sample_rate, 1.0)),
        send_default_pii=send_default_pii,
        before_send=_before_send,
        attach_stacktrace=True,
        max_breadcrumbs=50,
        debug=debug,
    )
    return True
