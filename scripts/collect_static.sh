#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

ENV_MODE="${ENV_MODE:-production}" # development|production
ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"

"${SCRIPT_DIR}/check_env.sh" "${ENV_MODE}" "${ENV_FILE}" >/dev/null

echo "Executando collectstatic..."
run_backend_manage collectstatic --noinput
