#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command npm

echo "Rodando ESLint no frontend..."
(cd "${FRONTEND_DIR}" && npm run lint:frontend)
