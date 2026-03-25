#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
RUN_TESTS="${RUN_TESTS:-1}"

"${SCRIPT_DIR}/check_env.sh" production "${ENV_FILE}"

if [[ "${RUN_TESTS}" == "1" ]]; then
  "${SCRIPT_DIR}/run_tests.sh" all
fi

echo "Validando backend para deploy..."
run_backend_manage check --deploy --fail-level WARNING

echo "Coletando estaticos do Django..."
run_backend_manage collectstatic --noinput

require_command npm
echo "Gerando build do frontend..."
(cd "${FRONTEND_DIR}" && npm ci && npm run build)

echo "Build de producao concluido."
