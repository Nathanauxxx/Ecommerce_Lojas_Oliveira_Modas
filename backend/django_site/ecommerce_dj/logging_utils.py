import contextvars
import json
import logging
import re
import time
from datetime import UTC, datetime
from uuid import uuid4

_REQUEST_ID_CTX = contextvars.ContextVar("request_id", default="-")

_SENSITIVE_KEY_PATTERN = re.compile(
    r"(?i)\b(password|passwd|token|secret|authorization|card|cvv)\b"
)
_BEARER_PATTERN = re.compile(r"(?i)bearer\s+[a-z0-9\-\._~\+/]+=*")


def get_request_id() -> str:
    return _REQUEST_ID_CTX.get()


def set_request_id(value: str) -> contextvars.Token:
    return _REQUEST_ID_CTX.set(value or "-")


def reset_request_id(token: contextvars.Token) -> None:
    _REQUEST_ID_CTX.reset(token)


def _sanitize_value(value):
    if isinstance(value, dict):
        sanitized = {}
        for key, item in value.items():
            if _SENSITIVE_KEY_PATTERN.search(str(key)):
                sanitized[key] = "***REDACTED***"
            else:
                sanitized[key] = _sanitize_value(item)
        return sanitized
    if isinstance(value, (list, tuple, set)):
        items = [_sanitize_value(item) for item in value]
        if isinstance(value, tuple):
            return tuple(items)
        if isinstance(value, set):
            return set(items)
        return items
    if isinstance(value, str):
        normalized = _BEARER_PATTERN.sub("Bearer ***REDACTED***", value)
        if _SENSITIVE_KEY_PATTERN.search(normalized):
            return "***REDACTED***"
        return normalized
    return value


class RequestContextFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = get_request_id()
        return True


class SensitiveDataFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _sanitize_value(record.msg)
        if record.args:
            record.args = _sanitize_value(record.args)
        return True


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": datetime.now(UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "request_id": getattr(record, "request_id", "-"),
            "message": record.getMessage(),
        }

        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)

        for field in ("path", "method", "status_code", "duration_ms"):
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value

        return json.dumps(payload, ensure_ascii=True, default=str)


class RequestIDLoggingMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        self.logger = logging.getLogger("app.request")

    def __call__(self, request):
        raw_request_id = (
            request.headers.get("X-Request-ID")
            or request.META.get("HTTP_X_REQUEST_ID")
            or ""
        )
        request_id = raw_request_id.strip()[:64] or uuid4().hex[:12]
        request.request_id = request_id

        token = set_request_id(request_id)
        started = time.perf_counter()
        response = None
        try:
            response = self.get_response(request)
            return response
        except Exception:
            self.logger.exception(
                "request.unhandled_exception",
                extra={
                    "path": request.path,
                    "method": request.method,
                },
            )
            raise
        finally:
            duration_ms = round((time.perf_counter() - started) * 1000, 2)
            if response is not None:
                response["X-Request-ID"] = request_id
                status_code = int(getattr(response, "status_code", 500))
                level = (
                    logging.ERROR
                    if status_code >= 500
                    else logging.WARNING if status_code >= 400 else logging.INFO
                )
                self.logger.log(
                    level,
                    "request.completed",
                    extra={
                        "path": request.path,
                        "method": request.method,
                        "status_code": status_code,
                        "duration_ms": duration_ms,
                    },
                )
            reset_request_id(token)
