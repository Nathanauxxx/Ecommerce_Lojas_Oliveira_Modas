# Launch Checklist

## 1) Pre-production hardening
- [ ] Set `DJANGO_DEBUG=False`
- [ ] Set a strong `DJANGO_SECRET_KEY`
- [ ] Set real `DJANGO_ALLOWED_HOSTS`
- [ ] Set exact `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`
- [ ] Keep `DJANGO_SECURE_SSL_REDIRECT=True` behind HTTPS

## 2) Database
- [ ] Provision managed Postgres
- [ ] Set `DATABASE_URL`
- [ ] Run migrations

## 3) Build and run with Docker
```bash
docker compose build
docker compose up -d
```

## 4) Backend health checks
- Swagger: `http://localhost:8001/api/docs/`
- Schema: `http://localhost:8001/api/schema/`
- Auth token: `POST /api/auth/token/`

## 5) Frontend checks
- Open `http://localhost:3000`
- Login with test user
- Create order from checkout
- Open `Meus pedidos`
- Open order detail
- Test `Repetir compra`

## 6) Production deployment sequence
1. Deploy backend with Postgres envs.
2. Run `python manage.py migrate`.
3. Deploy frontend with `REACT_APP_API_BASE` set to public backend URL.
4. Smoke test auth, checkout, and order history.

## 7) Post-launch
- [ ] Enable error monitoring (Sentry, Logtail, etc.)
- [ ] Add database backups
- [ ] Rotate secrets periodically
- [ ] Add payment provider webhooks and reconciliation
