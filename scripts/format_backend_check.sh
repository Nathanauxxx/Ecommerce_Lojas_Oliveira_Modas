#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command isort
require_command black

echo "Validando ordem de imports (isort)..."
(cd "${PROJECT_ROOT}" && isort --check-only backend/django_site)

echo "Validando formatacao (black)..."
(cd "${PROJECT_ROOT}" && black --check backend/django_site)
