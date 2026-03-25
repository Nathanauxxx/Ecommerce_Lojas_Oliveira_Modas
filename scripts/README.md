# Scripts de Automacao

## Dev
- `start_backend.sh` / `start_backend.ps1`: sobe backend local.
- `start_frontend.sh` / `start_frontend.ps1`: sobe frontend local.
- `run_migrations.sh`: executa migracoes.
- `create_superuser.sh`: cria superusuario.
- `run_tests.sh`: roda testes (`backend`, `frontend`, `all`).
- `lint_backend.sh`: executa flake8 no backend.
- `lint_frontend.sh`: executa ESLint no frontend.
- `format_backend.sh`: aplica isort + black no backend.
- `format_frontend.sh`: aplica Prettier no frontend.

## Build e Prod
- `check_env.sh`: valida variaveis obrigatorias (`development` ou `production`).
- `collect_static.sh`: roda `collectstatic`.
- `build_production.sh`: valida env + testes + check deploy + build frontend.
- `deploy_backend.sh` / `deploy_backend.ps1`: dispara deploy no Render.
- `deploy_frontend.sh` / `deploy_frontend.ps1`: dispara deploy na Vercel.
- `coverage_backend.sh`: cobertura de testes do backend.
- `coverage_frontend.sh`: cobertura de testes do frontend.
- `format_backend_check.sh`: valida formato backend sem alterar arquivo.
- `format_frontend_check.sh`: valida formato frontend sem alterar arquivo.

## Exemplo rapido
```bash
chmod +x scripts/*.sh
scripts/lint_backend.sh
scripts/lint_frontend.sh
scripts/format_backend.sh
scripts/format_frontend.sh
scripts/format_backend_check.sh
scripts/format_frontend_check.sh
scripts/check_env.sh production backend/django_site/.env
scripts/build_production.sh
scripts/coverage_backend.sh
scripts/coverage_frontend.sh
scripts/deploy_backend.sh
scripts/deploy_frontend.sh
```
