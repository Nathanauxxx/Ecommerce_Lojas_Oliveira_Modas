#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8000}"
ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
AUTO_MIGRATE="${AUTO_MIGRATE:-1}"

"${SCRIPT_DIR}/check_env.sh" development "${ENV_FILE}" >/dev/null

if [[ "${AUTO_MIGRATE}" == "1" ]]; then
  echo "Aplicando migracoes locais..."
  run_backend_manage migrate --noinput
fi

echo "Iniciando backend Django em http://${HOST}:${PORT}"
cd "${BACKEND_DIR}"
exec "${PYTHON_BIN}" manage.py runserver "${HOST}:${PORT}"
