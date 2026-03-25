# Deploy Sem GitHub (Docker Hub + Render + Vercel CLI)

Este fluxo publica o projeto sem conectar repositorio no GitHub.

## 1) Publicar backend no Docker Hub
Na raiz do projeto:

```powershell
./scripts/deploy_backend_no_github.ps1 -DockerHubUser <seu_usuario_dockerhub> -ImageName ecommerce-backend -Tag v1
```

Resultado esperado: imagem publicada como:

```text
<seu_usuario_dockerhub>/ecommerce-backend:v1
```

## 2) Criar backend no Render (Existing Image)
No painel do Render:

1. New + -> Web Service
2. Deploy an existing image from a registry
3. Image URL:

```text
docker.io/<seu_usuario_dockerhub>/ecommerce-backend:v1
```

4. Start Command:

```text
/app/entrypoint.sh
```

5. Environment variables:

```text
DJANGO_DEBUG=False
DJANGO_SECRET_KEY=<uma_chave_forte>
DJANGO_ALLOWED_HOSTS=<seu-backend.onrender.com>
CORS_ALLOWED_ORIGINS=<url-frontend-vercel>
CORS_ALLOWED_ORIGIN_REGEXES=^https://.*\.vercel\.app$
CSRF_TRUSTED_ORIGINS=<url-frontend-vercel>
DJANGO_SECURE_SSL_REDIRECT=True
DATABASE_URL=<connection string do Postgres no Render>
FRONTEND_BASE_URL=<url-frontend-vercel>
BACKEND_BASE_URL=https://<seu-backend.onrender.com>
MERCADO_PAGO_ACCESS_TOKEN=<access-token-producao>
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=<smtp-do-seu-provedor>
EMAIL_PORT=587
EMAIL_HOST_USER=<usuario-smtp>
EMAIL_HOST_PASSWORD=<senha-ou-app-password>
EMAIL_USE_TLS=True
DEFAULT_FROM_EMAIL=<no-reply@seudominio.com>
BOOTSTRAP_ADMIN_USER=True
ADMIN_USERNAME=admin
ADMIN_EMAIL=<seu-email-admin>
ADMIN_PASSWORD=<senha-forte-admin>
BOOTSTRAP_DEMO_USER=True
DEMO_USERNAME=demo
DEMO_PASSWORD=demo1234
```

6. Em seguida, crie um Postgres no Render e copie a `External Database URL` para `DATABASE_URL`.

## 3) Publicar frontend no Vercel via CLI
Instale a CLI (uma vez):

```powershell
npm install -g vercel
```

No frontend (raiz do projeto), configure env de producao:

```powershell
vercel env add REACT_APP_API_BASE production
```

Valor sugerido:

```text
https://<seu-backend.onrender.com>/api
```

Deploy:

```powershell
vercel --prod
```

## 4) Atualizar CORS/CSRF com URL final do frontend
Depois do deploy da Vercel, pegue a URL final e atualize no Render:

```text
CORS_ALLOWED_ORIGINS=https://<seu-frontend.vercel.app>
CSRF_TRUSTED_ORIGINS=https://<seu-frontend.vercel.app>
```

Faca redeploy do backend.

Para checkout real via Mercado Pago, valide tambem:

```text
FRONTEND_BASE_URL=https://<seu-frontend.vercel.app>
BACKEND_BASE_URL=https://<seu-backend.onrender.com>
MERCADO_PAGO_ACCESS_TOKEN=<access-token-producao>
```

No painel do Mercado Pago, configure a notificacao/webhook para:

```text
https://<seu-backend.onrender.com>/api/payments/mercadopago/webhook
```

Se quiser aceitar tambem novos deploys e aliases da Vercel sem editar o backend a cada URL nova, mantenha:

```text
CORS_ALLOWED_ORIGIN_REGEXES=^https://.*\.vercel\.app$
```

## 5) Smoke test final
1. Abrir frontend na Vercel.
2. Login.
3. Adicionar produto ao carrinho.
4. Finalizar checkout.
5. Abrir `Meus pedidos`.
6. Validar Swagger em `https://<seu-backend.onrender.com>/api/docs/`.
7. Acessar admin em `https://<seu-backend.onrender.com>/admin/`.
8. Conferir no admin se produtos e metodos de pagamento estao cadastrados.

Credenciais demo, se `BOOTSTRAP_DEMO_USER=True`:

```text
usuario: demo
senha: demo1234
```

Credenciais admin, se `BOOTSTRAP_ADMIN_USER=True`:

```text
usuario: admin
senha: <ADMIN_PASSWORD>
```

## Troubleshooting rapido
- Erro de porta no Render: confirme que o container usa `$PORT` (ja ajustado no `entrypoint.sh`).
- 401 no frontend: login novamente para renovar tokens.
- Login demo falhando em banco novo: confirme `BOOTSTRAP_DEMO_USER=True` e faca redeploy do backend.
- Admin sem acesso: confirme `BOOTSTRAP_ADMIN_USER=True` e `ADMIN_PASSWORD` configurado antes do redeploy.
- CORS bloqueado: confirme que `CORS_ALLOWED_ORIGINS` e `CSRF_TRUSTED_ORIGINS` usam a URL exata da Vercel.
