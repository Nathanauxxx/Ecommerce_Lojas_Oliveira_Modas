#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command isort
require_command black

echo "Aplicando isort no backend..."
(cd "${PROJECT_ROOT}" && isort --overwrite-in-place backend/django_site)

echo "Aplicando black no backend..."
(cd "${PROJECT_ROOT}" && black backend/django_site)
