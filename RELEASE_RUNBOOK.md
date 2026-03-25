# Release Runbook

## 0) Preconditions
- Docker local ja validado
- Frontend em `http://localhost:3000`
- Backend Swagger em `http://localhost:8001/api/docs/`

## 1) Push para GitHub
No terminal, na raiz do projeto:

```bash
git add .
git commit -m "release: production hardening, docker, jwt, order flow"
git branch -M main
git remote add origin <SEU_REPO_GITHUB_URL>
git push -u origin main
```

## 2) Deploy backend no Render (Blueprint)
1. Acesse Render -> New -> Blueprint.
2. Conecte o repo e selecione a branch `main`.
3. O Render vai usar `render.yaml` e criar:
   - web service: `ecommerce-backend`
   - postgres: `ecommerce-db`
4. Aguarde deploy terminar.

### 2.1) Coletar URL do backend
Exemplo:
- `https://ecommerce-backend.onrender.com`

## 3) Deploy frontend no Vercel
1. Acesse Vercel -> Add New -> Project.
2. Importe o mesmo repo.
3. Em Environment Variables, adicione:
   - `REACT_APP_API_BASE=https://ecommerce-backend.onrender.com/api`
4. Deploy.

### 3.1) Coletar URL do frontend
Exemplo:
- `https://ecommerce-frontend.vercel.app`

## 4) Ajustar envs finais no Render (backend)
No service `ecommerce-backend`, em Environment:

- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS=ecommerce-backend.onrender.com`
- `CORS_ALLOWED_ORIGINS=https://ecommerce-frontend.vercel.app`
- `CSRF_TRUSTED_ORIGINS=https://ecommerce-frontend.vercel.app`
- `DJANGO_SECURE_SSL_REDIRECT=True`
- `DATABASE_URL` ja vem do `render.yaml`
- `DJANGO_SECRET_KEY` ja gerada pelo Render

Depois clique em Redeploy.

## 5) Smoke test de producao
1. Abrir frontend (Vercel).
2. Fazer login (`demo` / `demo1234` se mantido).
3. Adicionar item no carrinho -> checkout -> confirmar pedido.
4. Abrir `Meus pedidos` e detalhe do pedido.
5. Testar `Repetir compra`.
6. Abrir Swagger: `https://ecommerce-backend.onrender.com/api/docs/`.

## 6) Go-live checklist curto
- [ ] Criar usuario admin de producao
- [ ] Trocar usuario demo/senha demo
- [ ] Confirmar CORS/CSRF sem wildcard
- [ ] Validar renovacao JWT
- [ ] Ativar monitoramento (Sentry opcional)
- [ ] Configurar dominio custom (opcional)
