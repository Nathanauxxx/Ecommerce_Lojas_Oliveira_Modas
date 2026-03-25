import os
import time

import django
from django.db import connections
from django.db.utils import OperationalError


def _to_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def main() -> int:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ecommerce_dj.settings")
    django.setup()

    timeout_seconds = _to_int("WAIT_FOR_DB_TIMEOUT", 60)
    interval_seconds = _to_int("WAIT_FOR_DB_INTERVAL", 2)
    max_attempts = max(1, timeout_seconds // max(1, interval_seconds))

    for attempt in range(1, max_attempts + 1):
        try:
            connection = connections["default"]
            connection.ensure_connection()
            print("Database is available.")
            return 0
        except OperationalError as exc:
            print(
                f"Database unavailable (attempt {attempt}/{max_attempts}): {exc}",
                flush=True,
            )
            if attempt >= max_attempts:
                print("Giving up waiting for database.", flush=True)
                return 1
            time.sleep(interval_seconds)

    return 1


if __name__ == "__main__":
    raise SystemExit(main())
