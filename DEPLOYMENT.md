# Production Deployment Guide

This guide covers all 11 DevOps production steps for deploying the **AI-Powered Tribal Scholarship & Fellowship Management System** on **Render (Backend + PostgreSQL + Redis + Celery OCR Worker)** and **Vercel (React + Vite Frontend)**, as well as self-hosted **Docker Compose**.

---

## 1. Frontend Production Build (React + Vite)

Verify the production bundle locally before pushing:

```bash
cd scholarship-frontend
npm ci
npm run build
npm run preview
```

- `vite.config.js` splits vendor/chart/icon chunks and disables production source maps.
- `vercel.json` rewrites all client routes to `/index.html` and injects `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` headers.

## 2. Django Production Settings (`config/settings_prod.py`)

Set `DJANGO_SETTINGS_MODULE=config.settings_prod` in production. It enforces:
- `DEBUG=False`, strict `ALLOWED_HOSTS`, `SECURE_SSL_REDIRECT`, HSTS, and `HttpOnly`/`Secure` cookies.
- Gunicorn behind reverse proxy (`SECURE_PROXY_SSL_HEADER`).
- Stateless JWT with refresh rotation and blacklisting.

## 3. Environment Variables

Copy `.env.example` in both `scholarship_backend/` and `scholarship-frontend/`. Generate a fresh Django secret key:

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Inject all production secrets via your host's Secrets Manager (Render Environment Groups, Vercel Project Settings, or AWS Secrets Manager). Never commit `.env`.

## 4. PostgreSQL Configuration

- Use PostgreSQL 15+ via `DATABASE_URL`.
- Connection pooling (`conn_max_age=600`) and `conn_health_checks=True` are enabled in `settings_prod.py`.
- Enable `DB_SSL_REQUIRE=True` for managed cloud PostgreSQL (Render, RDS, Neon, Supabase).

## 5. CORS & Allowed Hosts

Set exact origins with no trailing slashes:
- `DJANGO_ALLOWED_HOSTS=tribal-scholarship-api.onrender.com`
- `CORS_ALLOWED_ORIGINS=https://tribal-scholarship-portal.vercel.app`
- `CSRF_TRUSTED_ORIGINS=https://tribal-scholarship-portal.vercel.app,https://tribal-scholarship-api.onrender.com`
- `FRONTEND_URL=https://tribal-scholarship-portal.vercel.app`

## 6. Static & Media Files

- **Static files:** Served efficiently via `WhiteNoise` (`CompressedManifestStaticFilesStorage`). `entrypoint.sh` runs `python manage.py collectstatic --noinput` automatically on container start.
- **Media files (Applicant Documents):** Never stored under `staticfiles/` or served publicly by Nginx/CDN.

## 7. Secure Private Document Storage

1. Create a private **AWS S3** or **Cloudflare R2** bucket with **Block All Public Access** enabled and default server-side encryption (SSE-S3 / AES-256).
2. Create a least-privilege IAM user restricted to `s3:GetObject`, `s3:PutObject`, and `s3:DeleteObject` on that single bucket.
3. Set `USE_S3_STORAGE=True` in production. `settings_prod.py` enforces `default_acl="private"` and 5-minute pre-signed URLs (`AWS_QUERYSTRING_EXPIRE=300`), accessed only after Django RBAC + object-level ownership checks pass.

## 8. Background OCR Processing (Celery + Redis + PaddleOCR)

- Web containers handle API traffic only (`CONTAINER_ROLE=web`).
- A dedicated worker container (`CONTAINER_ROLE=worker`) consumes OCR jobs from Redis via `celery -A config worker --concurrency=2`.
- `CELERY_TASK_ACKS_LATE=True` and `CELERY_WORKER_PREFETCH_MULTIPLIER=1` prevent heavy OCR jobs from starving or dropping on worker restarts.
- If deploying on a low-RAM tier (< 2 GB), keep `OCR_ENGINE=tesseract` (PyMuPDF + OpenCV + Tesseract). On a 2 GB+ worker (`standard` plan), uncomment `paddlepaddle` and `paddleocr` in `requirements-prod.txt` and set `OCR_ENGINE=paddleocr`.

## 9. Logging & Error Monitoring

- Structured logs stream to `stdout`/`stderr` for Render/Docker/CloudWatch aggregation.
- Add `SENTRY_DSN` to activate Sentry Django + Celery error tracking with `send_default_pii=False` so student identity fields are never transmitted to external trackers.

## 10. Database Migrations & Seed Data

`entrypoint.sh` automatically runs `python manage.py migrate --noinput` before Gunicorn boots. On first deployment only, seed synthetic demonstration schemes/rules and create an initial admin:

```bash
python manage.py seed_demo_eligibility_rules
python manage.py createsuperuser
```

## 11. Step-by-Step Cloud Deployment

### Backend on Render
1. Push your repository to GitHub (confirm `git status` shows zero `.env` or `media/` files).
2. In Render, click **New -> Blueprint**, select your repo, and Render will detect `render.yaml` to provision PostgreSQL, Redis, Web API, and Celery OCR Worker.
3. Fill in the `sync: false` environment variables (`CORS_ALLOWED_ORIGINS`, S3 keys, SMTP app password, `SENTRY_DSN`).

### Frontend on Vercel
1. In Vercel, click **Add New -> Project** and import your GitHub repo.
2. Set **Root Directory** to `scholarship-frontend` and **Framework Preset** to `Vite`.
3. Add environment variable `VITE_API_BASE_URL=https://<your-render-api>.onrender.com/api/v1`.
4. Deploy, then copy the live Vercel URL back into Render's `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `FRONTEND_URL`.
