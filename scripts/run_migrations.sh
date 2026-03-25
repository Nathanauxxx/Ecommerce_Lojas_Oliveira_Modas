#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

ENV_FILE="${ENV_FILE:-${DEFAULT_ENV_FILE}}"
"${SCRIPT_DIR}/check_env.sh" development "${ENV_FILE}" >/dev/null

echo "Executando migracoes..."
run_backend_manage migrate "$@"
