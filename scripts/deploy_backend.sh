#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
RUN_PRECHECKS="${RUN_PRECHECKS:-1}"

if [[ "${RUN_PRECHECKS}" == "1" ]]; then
  "${SCRIPT_DIR}/check_env.sh" production "${ENV_FILE}"
  "${SCRIPT_DIR}/run_tests.sh" backend
  run_backend_manage check --deploy --fail-level WARNING
fi

if [[ -z "${RENDER_DEPLOY_HOOK_URL:-}" ]]; then
  echo "Erro: defina RENDER_DEPLOY_HOOK_URL para disparar deploy no Render." >&2
  exit 1
fi

require_command curl
echo "Disparando deploy do backend no Render..."
curl -fsS -X POST "${RENDER_DEPLOY_HOOK_URL}" >/dev/null
echo "Deploy do backend solicitado com sucesso."
