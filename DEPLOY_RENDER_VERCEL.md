# Deploy Guide (Render + Vercel)

## 1) Backend on Render
1. Push this repository to GitHub.
2. In Render, create a new Blueprint and select this repository.
3. Render will read `render.yaml` and create:
   - `ecommerce-backend` (web service)
   - `ecommerce-db` (Postgres)
4. After first deploy, copy backend URL, for example:
   - `https://ecommerce-backend.onrender.com`

## 2) Frontend on Vercel
1. In Vercel, import the same repository.
2. Framework preset: `Create React App`.
3. Build settings are in `vercel.json`.
4. Add only public environment variables in Vercel:
   - `REACT_APP_API_BASE=https://ecommerce-backend.onrender.com/api`
   - `REACT_APP_PUBLIC_STRIPE_KEY=pk_live_...` (if applicable)
5. Deploy and copy frontend URL.

## 3) Final backend env updates
In Render service `ecommerce-backend`, update:
- `CORS_ALLOWED_ORIGINS=<your-vercel-url>`
- `CSRF_TRUSTED_ORIGINS=<your-vercel-url>`
- `ALLOWED_HOSTS=<your-render-host>`
- `MERCADO_PAGO_ACCESS_TOKEN=<secret>`
- `JWT_SECRET_KEY=<secret>`
- `EMAIL_HOST`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` (if using SMTP)

Redeploy backend after env updates.

## 4) Security rules
- Never expose backend secrets in Vercel/React (`DJANGO_SECRET_KEY`, `DATABASE_URL`, payment secret keys).
- Keep `DJANGO_DEBUG=False` in production.
- URL-encode special characters in `DATABASE_URL` password (for example, `@` as `%40`).
- Keep `.env` files out of Git. Commit only `.env.example` templates.
## 5) Smoke test
- Open frontend URL.
- Login with your test user (or create production users).
- Add to cart -> checkout -> create order.
- Check Swagger at `/api/docs/`.

## Notes
- If local Docker build fails with daemon error, open Docker Desktop and wait until engine is running.
- Rotate credentials periodically (database, JWT, payment provider, SMTP).
