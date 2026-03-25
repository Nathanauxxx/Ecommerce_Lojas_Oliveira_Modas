#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

RUN_PRECHECKS="${RUN_PRECHECKS:-1}"

if [[ "${RUN_PRECHECKS}" == "1" ]]; then
  "${SCRIPT_DIR}/run_tests.sh" frontend
  require_command npm
  (cd "${FRONTEND_DIR}" && npm run build)
fi

if [[ -n "${VERCEL_DEPLOY_HOOK_URL:-}" ]]; then
  require_command curl
  echo "Disparando deploy do frontend via Vercel Deploy Hook..."
  curl -fsS -X POST "${VERCEL_DEPLOY_HOOK_URL}" >/dev/null
  echo "Deploy do frontend solicitado com sucesso."
  exit 0
fi

if ! command -v npx >/dev/null 2>&1; then
  echo "Erro: npx nao encontrado e VERCEL_DEPLOY_HOOK_URL nao foi definido." >&2
  exit 1
fi

echo "Deploy do frontend via Vercel CLI..."
if [[ -n "${VERCEL_TOKEN:-}" ]]; then
  (cd "${FRONTEND_DIR}" && npx vercel --prod --yes --token "${VERCEL_TOKEN}")
else
  (cd "${FRONTEND_DIR}" && npx vercel --prod --yes)
fi

echo "Deploy do frontend concluido."
