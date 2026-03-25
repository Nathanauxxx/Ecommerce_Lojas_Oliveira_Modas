#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

TARGET_ENV="${1:-production}" # development|production
ENV_FILE="${2:-${DEFAULT_ENV_FILE}}"

if [[ -f "${ENV_FILE}" ]]; then
  load_env_file "${ENV_FILE}"
else
  echo "Aviso: arquivo de env nao encontrado em ${ENV_FILE}. Validando apenas variaveis do shell."
fi

declare -a missing=()
declare -a errors=()

require_var() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    missing+=("${name}")
  fi
}

if [[ "${TARGET_ENV}" == "production" ]]; then
  require_var "ENVIRONMENT"
  require_var "DJANGO_SECRET_KEY"
  require_var "DJANGO_DEBUG"
  require_var "DATABASE_URL"
  require_var "CORS_ALLOWED_ORIGINS"
  require_var "CSRF_TRUSTED_ORIGINS"
  require_var "JWT_SECRET_KEY"

  if [[ -z "${ALLOWED_HOSTS:-}" && -z "${DJANGO_ALLOWED_HOSTS:-}" ]]; then
    missing+=("ALLOWED_HOSTS (ou DJANGO_ALLOWED_HOSTS)")
  fi

  case "${DJANGO_DEBUG,,}" in
    false|0|no|off) ;;
    *) errors+=("DJANGO_DEBUG deve ser False em producao.") ;;
  esac

  if [[ "${CORS_ALLOW_ALL_ORIGINS:-false}" =~ ^([Tt]rue|1|yes|on)$ ]]; then
    errors+=("CORS_ALLOW_ALL_ORIGINS nao pode ser True em producao.")
  fi

  if [[ "${PAYMENT_PROVIDER:-mercadopago}" == "mercadopago" && -z "${MERCADO_PAGO_ACCESS_TOKEN:-}" ]]; then
    missing+=("MERCADO_PAGO_ACCESS_TOKEN")
  fi

  if [[ "${PAYMENT_PROVIDER:-}" == "stripe" ]]; then
    [[ -n "${STRIPE_SECRET_KEY:-}" ]] || missing+=("STRIPE_SECRET_KEY")
    [[ -n "${STRIPE_WEBHOOK_SECRET:-}" ]] || missing+=("STRIPE_WEBHOOK_SECRET")
  fi
fi

if [[ "${#missing[@]}" -gt 0 ]]; then
  echo "Erro: variaveis obrigatorias ausentes (${TARGET_ENV}):"
  for item in "${missing[@]}"; do
    echo "- ${item}"
  done
  exit 1
fi

if [[ "${#errors[@]}" -gt 0 ]]; then
  echo "Erro de validacao de ambiente (${TARGET_ENV}):"
  for item in "${errors[@]}"; do
    echo "- ${item}"
  done
  exit 1
fi

echo "OK: validacao de ambiente (${TARGET_ENV}) concluida."
