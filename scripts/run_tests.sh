#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

TARGET="${1:-all}" # backend|frontend|all

run_backend() {
  echo "Rodando testes do backend..."
  run_backend_manage test
}

run_frontend() {
  require_command npm
  echo "Rodando testes do frontend..."
  (cd "${FRONTEND_DIR}" && CI=true npm run test:ci)
}

case "${TARGET}" in
  backend) run_backend ;;
  frontend) run_frontend ;;
  all)
    run_backend
    run_frontend
    ;;
  *)
    echo "Uso: $0 [backend|frontend|all]" >&2
    exit 1
    ;;
esac
