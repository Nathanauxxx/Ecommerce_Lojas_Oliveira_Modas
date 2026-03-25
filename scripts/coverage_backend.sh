#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command coverage

ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
"${SCRIPT_DIR}/check_env.sh" development "${ENV_FILE}" >/dev/null

echo "Executando cobertura do backend..."
(cd "${BACKEND_DIR}" && coverage run --rcfile "${PROJECT_ROOT}/.coveragerc" manage.py test)
(cd "${BACKEND_DIR}" && coverage report -m)
