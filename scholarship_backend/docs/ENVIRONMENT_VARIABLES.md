# Environment Variables Reference

Never commit `.env` files containing real credentials to Git. Use `.env.example` with placeholders in version control.

## Backend (`scholarship_backend/.env`)

| Variable | Required | Default (Local Dev) | Description |
| :--- | :---: | :--- | :--- |
| `DJANGO_SECRET_KEY` | Yes | *(generate random 50-char key)* | Django cryptographic signing key |
| `DJANGO_DEBUG` | Yes | `True` (set `False` in prod) | Enables debug tracebacks locally only |
| `ALLOWED_HOSTS` | Yes | `127.0.0.1,localhost` | Comma-separated allowed hostnames |
| `DATABASE_URL` | Yes | `postgres://mota_user:...@127.0.0.1:5432/mota_scholarship_db` | PostgreSQL connection string |
| `CORS_ALLOWED_ORIGINS` | Yes | `http://localhost:5173,http://127.0.0.1:5173` | Allowed React frontend origins |
| `JWT_ACCESS_MINUTES` | No | `30` | Access token lifetime in minutes |
| `JWT_REFRESH_DAYS` | No | `7` | Refresh token lifetime in days |
| `CELERY_TASK_ALWAYS_EAGER` | No | `True` | Runs OCR/eligibility tasks inline without Redis locally |
| `OCR_BACKEND` | No | `tesseract` | `tesseract` (default) or `paddleocr` |
| `EMAIL_BACKEND` | No | `django.core.mail.backends.console.EmailBackend` | Use `smtp.EmailBackend` for real emails |
| `EMAIL_HOST` | SMTP | `smtp.gmail.com` | Outgoing SMTP host |
| `EMAIL_PORT` | SMTP | `465` | `465` (SSL) or `587` (TLS) |
| `EMAIL_USE_SSL` | SMTP | `True` | Enable implicit SSL (port 465) |
| `EMAIL_USE_TLS` | SMTP | `False` | Enable STARTTLS (port 587) |
| `EMAIL_HOST_USER` | SMTP | *(your sender Gmail)* | Authenticated SMTP username |
| `EMAIL_HOST_PASSWORD` | SMTP | *(16-char Google App Password, no spaces)* | Never use your normal Gmail password |
| `DEFAULT_FROM_EMAIL` | No | `noreply@mota-portal.local` | Sender address on application report emails |

## Frontend (`scholarship_frontend/.env`)

| Variable | Required | Default (Local Dev) | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | Yes | `http://127.0.0.1:8000/api/v1` | Base URL for Django REST Framework API |
