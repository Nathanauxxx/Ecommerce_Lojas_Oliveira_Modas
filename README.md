# 1. Ecommerce NOMA Studio

## 2. Descricao Breve do Sistema
Aplicacao de e-commerce full stack com catalogo de produtos, autenticacao de usuarios, carrinho, checkout, acompanhamento de pedidos e area administrativa para gestao de produtos/estoque.

## 3. Funcionalidades Principais do E-commerce
- Catalogo de produtos com filtros e ordenacao.
- Detalhe de produto com variantes (ex.: tamanho) e controle de estoque.
- Carrinho de compras com atualizacao de quantidade.
- Checkout com criacao de pedidos.
- Cadastro/login de usuarios com JWT.
- Area do cliente (minha conta, meus pedidos, detalhe do pedido, cancelamento).
- Integracao com provedor de pagamento (Mercado Pago) e webhook.
- Area administrativa para CRUD de produtos, variantes e upload de imagem.
- Documentacao da API com Swagger em `/api/docs/`.

## 4. Stack Utilizada
- Backend: Python + Django + Django REST Framework
- Frontend: React (Create React App)
- Banco de dados: PostgreSQL
- Deploy backend: Render
- Deploy frontend: Vercel
- Infra complementar: Gunicorn, WhiteNoise, django-cors-headers

## 5. Estrutura do Projeto
```text
ecommerce/
  backend/
    requirements.txt
    django_site/
      manage.py
      .env.example
      entrypoint.sh
      ecommerce_dj/
        settings.py
        urls.py
      catalog/
        models.py
        views.py
        urls.py
  src/
    App.js
    storefront/
    admin/
  public/
  package.json
  .env.example                # frontend
  render.yaml                 # blueprint do Render
  vercel.json                 # configuracao do Vercel
  docker-compose.yml
```

## 6. Pre-requisitos para Rodar Localmente
- Python 3.12+
- Node.js 20+
- npm 10+
- PostgreSQL 16+ (ou Docker para subir Postgres)
- Git

## 7. Como Clonar o Repositorio
```bash
git clone <URL_DO_REPOSITORIO>
cd ecommerce
```

## 8. Como Configurar o Backend Django
### 8.1 Criacao de ambiente virtual
Linux/macOS:
```bash
python -m venv .venv
source .venv/bin/activate
```

Windows PowerShell:
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 8.2 Instalacao de dependencias
```bash
pip install -r backend/requirements.txt
```

### 8.3 Configuracao do `.env`
Crie o arquivo `backend/django_site/.env` com base em `backend/django_site/.env.example`.

### 8.4 Migracoes
```bash
cd backend/django_site
python manage.py migrate
```

### 8.5 Criacao de superusuario
```bash
python manage.py createsuperuser
```

### 8.6 Rodar servidor
```bash
python manage.py runserver 127.0.0.1:8000
```

Backend disponivel em `http://127.0.0.1:8000`.

## 9. Como Configurar o Frontend React
### 9.1 Instalacao de dependencias
No diretorio raiz do projeto:
```bash
npm install
```

### 9.2 Configuracao do `.env`
Crie o arquivo `.env` na raiz com base em `.env.example`.

### 9.3 Rodar servidor local
```bash
npm start
```

Frontend disponivel em `http://localhost:3000`.

## 10. Como Conectar Frontend e Backend
No `.env` do frontend, configure origem + versao da API:
```env
REACT_APP_API_ORIGIN=http://127.0.0.1:8000
REACT_APP_API_VERSION=v1
# opcional: override completo
# REACT_APP_API_BASE=http://127.0.0.1:8000/api/v1
```

O frontend monta a base como `REACT_APP_API_ORIGIN + /api/${REACT_APP_API_VERSION}`.
Assim fica facil migrar de `v1` para `v2` sem alterar codigo de tela.

## 11. Como Configurar PostgreSQL
### Opcao A: Banco local instalado
Crie um banco e usuario no PostgreSQL e configure `DATABASE_URL`.

Exemplo:
```env
DATABASE_URL=postgresql://ecommerce_user:Senha%402026%21@localhost:5432/ecommerce_db
```

Observacao: caracteres especiais na senha devem ser URL-encoded (`@` -> `%40`, `!` -> `%21`).

### Opcao B: Subir Postgres com Docker
```bash
docker run --name ecommerce-db -e POSTGRES_DB=ecommerce -e POSTGRES_USER=ecommerce -e POSTGRES_PASSWORD=ecommerce -p 5432:5432 -d postgres:16-alpine
```

## 12. Variaveis de Ambiente Necessarias
Backend (principais):
- `ENVIRONMENT`
- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG`
- `ALLOWED_HOSTS` (ou `DJANGO_ALLOWED_HOSTS`)
- `DATABASE_URL`
- `CORS_ALLOWED_ORIGINS`
- `CORS_ALLOW_CREDENTIALS`
- `CSRF_TRUSTED_ORIGINS`
- `JWT_SECRET_KEY`
- `PAYMENT_PROVIDER`
- `MERCADO_PAGO_ACCESS_TOKEN` (quando `PAYMENT_PROVIDER=mercadopago`)
- `EMAIL_*` (quando usar SMTP)
- `SENTRY_DSN` (opcional, recomendado em producao)
- `SENTRY_TRACES_SAMPLE_RATE` (ex: `0.1`)
- `LOG_LEVEL`

Frontend (publicas):
- `REACT_APP_API_ORIGIN`
- `REACT_APP_API_VERSION` (ex: `v1`, `v2`)
- `REACT_APP_API_BASE` (opcional, override completo)
- `REACT_APP_PUBLIC_STRIPE_KEY` (se aplicavel)
- `REACT_APP_APP_NAME`
- `REACT_APP_SENTRY_DSN_PUBLIC` (opcional, recomendado em producao)
- `REACT_APP_SENTRY_TRACES_SAMPLE_RATE`

## 13. Como Rodar o Projeto Completo em Ambiente Local
Terminal 1 (backend):
```bash
cd backend/django_site
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

Terminal 2 (frontend):
```bash
npm install
npm start
```

Acesse `http://localhost:3000`.

### 13.1 Scripts de Automacao (`scripts/`)
Antes de usar no Linux/macOS:
```bash
chmod +x scripts/*.sh
```

Scripts de desenvolvimento:
- `scripts/start_backend.sh`: inicia backend local (`AUTO_MIGRATE=1` por padrao).
- `scripts/start_frontend.sh`: inicia frontend local.
- `scripts/run_migrations.sh`: aplica migracoes.
- `scripts/create_superuser.sh`: cria superusuario.
- `scripts/run_tests.sh backend|frontend|all`: roda testes.

Scripts de producao/build:
- `scripts/check_env.sh development|production [arquivo_env]`: valida variaveis obrigatorias.
- `scripts/collect_static.sh`: roda `collectstatic`.
- `scripts/build_production.sh`: valida env de producao + testes + `check --deploy` + build frontend.
- `scripts/deploy_backend.sh`: dispara deploy do backend via `RENDER_DEPLOY_HOOK_URL`.
- `scripts/deploy_frontend.sh`: dispara deploy do frontend via `VERCEL_DEPLOY_HOOK_URL` (ou Vercel CLI).

Alternativas Windows (PowerShell):
- `scripts/start_backend.ps1`
- `scripts/start_frontend.ps1`
- `scripts/deploy_backend.ps1`
- `scripts/deploy_frontend.ps1`

Exemplos de uso:
```bash
scripts/start_backend.sh
scripts/start_frontend.sh
scripts/run_migrations.sh
scripts/create_superuser.sh
scripts/run_tests.sh all
scripts/check_env.sh production backend/django_site/.env
scripts/build_production.sh
RENDER_DEPLOY_HOOK_URL='https://api.render.com/deploy/srv-xxx?key=yyy' scripts/deploy_backend.sh
VERCEL_DEPLOY_HOOK_URL='https://api.vercel.com/v1/integrations/deploy/xxx' scripts/deploy_frontend.sh
```

Observacao:
- Use scripts de `start_*`, `run_migrations.sh`, `create_superuser.sh` no fluxo de desenvolvimento.
- Use `check_env.sh`, `collect_static.sh`, `build_production.sh` e `deploy_*` para pipeline de release/producao.

### 13.2 Testes Automatizados
Backend (Django):
```bash
cd backend/django_site
python manage.py test
```

Frontend (React):
```bash
npm run test:ci
```

Cobertura:
```bash
scripts/coverage_backend.sh
scripts/coverage_frontend.sh
```

Arquivos de referencia:
- `backend/django_site/catalog/test_models.py`
- `backend/django_site/catalog/test_serializers.py`
- `backend/django_site/catalog/test_api_core_flows.py`
- `src/storefront/shared.test.js`
- `src/storefront/CheckoutFlow.test.js`

### 13.3 Lint e Formatacao Automatizada
Ferramentas adotadas no projeto:
- Frontend: ESLint + Prettier
- Backend: flake8 + isort + black
- Git hook: pre-commit

Arquivos de configuracao:
- `.eslintrc.json`
- `.eslintignore`
- `.prettierrc.json`
- `.prettierignore`
- `.flake8`
- `pyproject.toml` (black + isort)
- `.pre-commit-config.yaml`

Instalacao:
```bash
# frontend
npm install

# backend (inclui ferramentas de qualidade)
pip install -r backend/requirements-dev.txt
```

Comandos frontend:
```bash
npm run lint:frontend
npm run lint:frontend:fix
npm run format:frontend
npm run format:frontend:check
```

Comandos backend:
```bash
scripts/lint_backend.sh
scripts/format_backend.sh
scripts/format_backend_check.sh
```

Ativando pre-commit:
```bash
pre-commit install
pre-commit run --all-files
```

Observacoes:
- `eslint-config-prettier` evita conflito entre regras do ESLint e formatacao do Prettier.
- `format_*_check` serve para CI (valida sem alterar arquivo).
- `format_*` serve para desenvolvimento local (corrige automaticamente).

## 14. Como Fazer Deploy do Backend no Render
1. Suba o repositorio no GitHub.
2. No Render, crie um Blueprint apontando para o repositorio (usa `render.yaml`).
3. O serviço `ecommerce-backend` sera criado com:
   - Build: `pip install -r backend/requirements.txt`
   - Start: `sh -c "cd backend/django_site && sh entrypoint.sh"`
4. Configure as variaveis de ambiente de producao no painel do Render.
5. Apos deploy, valide:
   - `https://<backend>/api/docs/`
   - `https://<backend>/api/v1/products`
   - `https://<backend>/api/v2/products`
6. Opcional: configure um Deploy Hook no Render e use:
```bash
RENDER_DEPLOY_HOOK_URL='https://api.render.com/deploy/srv-xxx?key=yyy' scripts/deploy_backend.sh
```

## 15. Como Fazer Deploy do Frontend na Vercel
1. Importe o mesmo repositorio na Vercel.
2. Framework: Create React App.
3. Configure env publica:
```env
REACT_APP_API_ORIGIN=https://<seu-backend-render>
REACT_APP_API_VERSION=v1
```
4. Deploy.
5. Copie a URL do frontend e atualize CORS/CSRF no backend.
6. Opcional: configure um Deploy Hook na Vercel e use:
```bash
VERCEL_DEPLOY_HOOK_URL='https://api.vercel.com/v1/integrations/deploy/xxx' scripts/deploy_frontend.sh
```

## 16. Como Configurar as Variaveis de Ambiente em Producao
### Render (backend)
Defina no painel do serviço:
- `ENVIRONMENT=production`
- `DJANGO_DEBUG=False`
- `DJANGO_SECRET_KEY` (segredo forte)
- `JWT_SECRET_KEY` (segredo forte e diferente)
- `ALLOWED_HOSTS=<host-render>,<api-custom-domain>`
- `CORS_ALLOWED_ORIGINS=https://<frontend-vercel>,https://<frontend-dominio>`
- `CSRF_TRUSTED_ORIGINS=https://<frontend-vercel>,https://<frontend-dominio>`
- `CORS_ALLOW_CREDENTIALS=True` quando usar refresh token em cookie HttpOnly entre frontend/backend
- `DATABASE_URL` do PostgreSQL do Render
- `MERCADO_PAGO_ACCESS_TOKEN` (se aplicavel)
- `SENTRY_DSN` (se usar monitoramento com Sentry)
- `SENTRY_ENVIRONMENT=production`
- `SENTRY_TRACES_SAMPLE_RATE=0.1` (ajuste conforme custo/volume)

### Vercel (frontend)
Somente variaveis publicas `REACT_APP_*`.
Nunca incluir segredos do backend.

## 17. Como Configurar CORS e CSRF
No `settings.py` ja esta preparado para env:
```python
CORS_ALLOWED_ORIGINS = env_to_list('CORS_ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = env_to_bool('CORS_ALLOW_CREDENTIALS', True)
CSRF_TRUSTED_ORIGINS = env_to_list('CSRF_TRUSTED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')
ALLOWED_HOSTS = env_to_list_fallback(['ALLOWED_HOSTS', 'DJANGO_ALLOWED_HOSTS'], 'localhost,127.0.0.1')
```

Boas praticas:
- Nunca usar `CORS_ALLOW_ALL_ORIGINS=True` em producao.
- Incluir apenas dominios reais do frontend em `CORS_ALLOWED_ORIGINS` e `CSRF_TRUSTED_ORIGINS`.
- Usar HTTPS em producao.

## 18. Problemas Comuns e Solucoes
- Erro CORS no navegador:
  - Verifique se a origem exata do frontend (schema + host + porta) esta em `CORS_ALLOWED_ORIGINS`.
- `CSRF token missing`:
  - Verifique `CSRF_TRUSTED_ORIGINS` e estrategia de autenticacao (JWT vs sessao/cookie).
- Backend recusando requisicoes:
  - Verifique `ALLOWED_HOSTS` com host do backend em producao.
- Frontend chamando API errada:
  - Verifique `REACT_APP_API_ORIGIN` + `REACT_APP_API_VERSION` no Vercel/local.
- Erro por barra/porta/http-https:
  - Use origens consistentes (`https://` em producao, sem path final).

## 19. Boas Praticas de Seguranca
- Nunca versionar `.env` com segredos.
- Versionar apenas `.env.example`.
- `DJANGO_DEBUG=False` em producao.
- Segredos diferentes para `DJANGO_SECRET_KEY` e `JWT_SECRET_KEY`.
- Rotacionar chaves periodicamente.
- Forcar HTTPS e cookies seguros em producao.
- Limitar CORS/CSRF a dominios necessarios.
- Evitar logs com dados sensiveis.

## 20. Melhorias Futuras Sugeridas
- Monitoramento e alertas (Sentry/Logtail).
- Rate limiting na API e protecao anti-bot.
- Webhooks de pagamento com assinatura/verificacao adicional.
- Backups e plano de disaster recovery para PostgreSQL.
- Ambientes separados (dev/staging/prod) com variaveis isoladas.

### 20.1 Integracao com GitHub Actions
O projeto inclui CI/CD separado por dominio:
- `.github/workflows/backend-ci.yml`: lint + format check + testes do Django em `pull_request` e `push` na `main`.
- `.github/workflows/frontend-ci.yml`: lint + format check + testes + build React em `pull_request` e `push` na `main`.
- `.github/workflows/deploy.yml`: validacao minima antes de publicar e deploy automatico em `push` na `main` (ou manual via `workflow_dispatch` com `backend`, `frontend` ou `all`).

Segredos recomendados no GitHub:
- `RENDER_DEPLOY_HOOK_URL`
- `VERCEL_DEPLOY_HOOK_URL`

No job de deploy, os scripts `scripts/deploy_backend.sh` e `scripts/deploy_frontend.sh` sao reutilizados para manter padronizacao.
Recomendado tambem:
- habilitar branch protection na `main` com PR obrigatorio;
- exigir status checks de `backend-ci` e `frontend-ci`;
- configurar o `Environment` `production` no GitHub com reviewers obrigatorios.

## 21. Licenca
Licenca ainda nao definida no repositorio.
Se for distribuir/publicar o projeto, adicione um arquivo `LICENSE` (ex.: MIT, Apache-2.0).

## 22. Monitoramento Basico (Sentry + Healthcheck)
Backend Django:
- Endpoint de disponibilidade: `GET /healthz/` (ou `GET /health/`).
- O endpoint retorna `200` quando app + banco estao OK.
- Retorna `503` quando o banco esta indisponivel.
- Em `render.yaml`, use `healthCheckPath: /healthz/` para o Render monitorar automaticamente.

Sentry no backend:
- Configure `SENTRY_DSN` no Render.
- O backend inicializa Sentry automaticamente quando `SENTRY_DSN` estiver definido.
- Campos sensiveis (`password`, `token`, `authorization`, `card`, `cvv`) sao mascarados antes do envio.

Sentry no frontend:
- Configure `REACT_APP_SENTRY_DSN_PUBLIC` na Vercel.
- Inicializacao ocorre no bootstrap do app (`src/index.js`).
- Erros de `ErrorBoundary`, `window.onerror` e `unhandledrejection` sao capturados.
- Contexto sensivel tambem e mascarado antes do envio.

Monitoramento de uptime:
- Render monitora backend via `healthCheckPath`.
- Para alerta externo, use UptimeRobot/Better Stack apontando para `https://<backend>/healthz/`.
- Defina alertas separados para indisponibilidade (critico) e aumento de erros (warning).

## 23. Versionamento de API (v1 e v2)
Rotas disponiveis:
- `GET /api/v1/products`
- `GET /api/v1/orders/me`
- `GET /api/v2/products`
- `GET /api/v2/products/<id>`

Estrutura:
- `catalog/api/v1/urls.py`: contrato estavel (legado/atual).
- `catalog/api/v2/urls.py`: endpoints em evolucao.
- `catalog/api/v2/views.py`: comportamento especifico da nova versao.
- `catalog/api/v2/serializers.py`: formato de resposta versionado.

Compatibilidade:
- `api/` continua apontando para `v1` temporariamente para nao quebrar clientes antigos.
- Novos clientes devem usar sempre `/api/v1/` ou `/api/v2/`.
- Quando for descontinuar `v1`, comunique janela de migracao e monitore trafego por versao.

---

## Exemplo de `.env.example` do Backend (referencia)
```env
ENVIRONMENT=development
DJANGO_SECRET_KEY=change-me-with-a-long-random-value
DJANGO_DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
CORS_ALLOW_CREDENTIALS=True
CORS_ALLOWED_ORIGIN_REGEXES=
CSRF_TRUSTED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
DJANGO_SECURE_SSL_REDIRECT=False
DJANGO_SECURE_HSTS_SECONDS=31536000
DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS=True
DJANGO_SECURE_HSTS_PRELOAD=True
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
EMAIL_HOST=smtp.provider.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-user
EMAIL_HOST_PASSWORD=change-me
EMAIL_USE_TLS=True
EMAIL_USE_SSL=False
DEFAULT_FROM_EMAIL=Ecommerce <no-reply@example.com>
JWT_SECRET_KEY=change-me-jwt-secret
JWT_ACCESS_MINUTES=15
JWT_REFRESH_DAYS=7
JWT_ROTATE_REFRESH_TOKENS=True
JWT_BLACKLIST_AFTER_ROTATION=True
AUTH_REFRESH_COOKIE_NAME=refresh_token
AUTH_REFRESH_COOKIE_PATH=/api/auth/
AUTH_REFRESH_COOKIE_SECURE=False
AUTH_REFRESH_COOKIE_SAMESITE=Lax
AUTH_REFRESH_COOKIE_MAX_AGE=604800
PAYMENT_PROVIDER=mercadopago
MERCADO_PAGO_ACCESS_TOKEN=change-me
STRIPE_SECRET_KEY=change-me
STRIPE_WEBHOOK_SECRET=change-me
FRETE_API_KEY=change-me
ERP_API_KEY=change-me
ANTI_FRAUD_API_KEY=change-me
FRONTEND_BASE_URL=http://localhost:3000
BACKEND_BASE_URL=http://127.0.0.1:8000
SENTRY_DSN=
SENTRY_ENVIRONMENT=development
SENTRY_RELEASE=
SENTRY_TRACES_SAMPLE_RATE=0.0
SENTRY_SEND_DEFAULT_PII=False
SENTRY_DEBUG=False
LOG_LEVEL=INFO
LOG_FORMAT=plain
```

## Exemplo de `.env.example` do Frontend (referencia)
```env
REACT_APP_ENV=development
REACT_APP_API_ORIGIN=http://127.0.0.1:8000
REACT_APP_API_VERSION=v1
# REACT_APP_API_BASE=http://127.0.0.1:8000/api/v1
REACT_APP_PUBLIC_STRIPE_KEY=pk_test_change_me
REACT_APP_APP_NAME=Ecommerce
REACT_APP_SENTRY_DSN_PUBLIC=
REACT_APP_SENTRY_TRACES_SAMPLE_RATE=0.1
REACT_APP_RELEASE=
REACT_APP_LOG_LEVEL=info
REACT_APP_ENABLE_CLIENT_LOGS=true
REACT_APP_LOG_ENDPOINT=
```



