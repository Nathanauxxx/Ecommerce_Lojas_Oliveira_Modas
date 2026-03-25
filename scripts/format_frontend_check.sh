#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command npm

echo "Validando formatacao do frontend (Prettier)..."
(cd "${FRONTEND_DIR}" && npm run format:frontend:check)
