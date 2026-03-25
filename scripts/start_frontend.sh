#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

AUTO_INSTALL="${AUTO_INSTALL:-0}"
export BROWSER="${BROWSER:-none}"

require_command npm

if [[ "${AUTO_INSTALL}" == "1" ]]; then
  echo "Instalando dependencias do frontend..."
  run_frontend_npm install
fi

echo "Iniciando frontend React em http://localhost:3000"
cd "${FRONTEND_DIR}"
exec npm start
