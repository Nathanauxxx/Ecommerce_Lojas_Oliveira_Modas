#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

require_command flake8

echo "Rodando flake8 no backend..."
(cd "${PROJECT_ROOT}" && flake8 backend/django_site)
