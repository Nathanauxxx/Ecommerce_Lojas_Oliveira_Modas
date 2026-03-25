import logging
import os
import time

from django.db import connections
from django.db.utils import OperationalError
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET

logger = logging.getLogger("app.health")


def _check_database() -> dict[str, object]:
    started = time.perf_counter()
    try:
        with connections["default"].cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except OperationalError:
        logger.exception("healthcheck.database_unavailable")
        return {"status": "error", "error": "database_unavailable"}

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    return {"status": "ok", "latency_ms": latency_ms}


@require_GET
def healthcheck(request):
    db_check = _check_database()
    status_ok = db_check["status"] == "ok"
    status = "ok" if status_ok else "degraded"

    payload = {
        "status": status,
        "service": "ecommerce-backend",
        "environment": (os.getenv("ENVIRONMENT", "development") or "development"),
        "timestamp": timezone.now().isoformat(),
        "checks": {
            "app": {"status": "ok"},
            "database": db_check,
        },
    }
    return JsonResponse(payload, status=200 if status_ok else 503)
