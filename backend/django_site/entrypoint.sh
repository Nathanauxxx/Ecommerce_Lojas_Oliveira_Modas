#!/bin/sh
set -eu

is_true() {
  value="$(printf "%s" "${1:-}" | tr '[:upper:]' '[:lower:]')"
  [ "$value" = "1" ] || [ "$value" = "true" ] || [ "$value" = "yes" ] || [ "$value" = "on" ]
}

APP_ENV="${APP_ENV:-production}"
PORT="${PORT:-8000}"
WAIT_FOR_DB="${WAIT_FOR_DB:-true}"
RUN_MIGRATIONS="${RUN_MIGRATIONS:-true}"
COLLECT_STATIC="${COLLECT_STATIC:-false}"
BOOTSTRAP_ROLES="${BOOTSTRAP_ROLES:-false}"
WEB_CONCURRENCY="${WEB_CONCURRENCY:-3}"
GUNICORN_TIMEOUT="${GUNICORN_TIMEOUT:-60}"

if is_true "$WAIT_FOR_DB"; then
  python /app/wait_for_db.py
fi

if is_true "$RUN_MIGRATIONS"; then
  python manage.py migrate --noinput
fi

python manage.py bootstrap_admin_user

if is_true "$BOOTSTRAP_ROLES"; then
  python manage.py bootstrap_roles
fi

if is_true "$COLLECT_STATIC" || [ "$APP_ENV" = "production" ]; then
  python manage.py collectstatic --noinput
fi

if [ "$APP_ENV" = "development" ]; then
  exec python manage.py runserver "0.0.0.0:${PORT}"
fi

exec gunicorn ecommerce_dj.wsgi:application \
  --bind "0.0.0.0:${PORT}" \
  --workers "${WEB_CONCURRENCY}" \
  --timeout "${GUNICORN_TIMEOUT}"
