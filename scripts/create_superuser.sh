#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
"${SCRIPT_DIR}/check_env.sh" development "${ENV_FILE}" >/dev/null

if [[ "${1:-}" == "--noinput" ]]; then
  : "${DJANGO_SUPERUSER_USERNAME:?Defina DJANGO_SUPERUSER_USERNAME para --noinput.}"
  : "${DJANGO_SUPERUSER_EMAIL:?Defina DJANGO_SUPERUSER_EMAIL para --noinput.}"
  : "${DJANGO_SUPERUSER_PASSWORD:?Defina DJANGO_SUPERUSER_PASSWORD para --noinput.}"
fi

echo "Criando superusuario..."
run_backend_manage createsuperuser "$@"
