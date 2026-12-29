#!/usr/bin/env bash
set -euo pipefail

ROLE="${CONTAINER_ROLE:-web}"

if [ "$ROLE" = "web" ]; then
  echo "Running database migrations..."
  python manage.py migrate --noinput

  echo "Collecting static files..."
  python manage.py collectstatic --noinput

  echo "Starting Gunicorn..."
  exec gunicorn config.wsgi:application     --bind "0.0.0.0:${PORT:-8000}"     --workers "${GUNICORN_WORKERS:-3}"     --threads "${GUNICORN_THREADS:-2}"     --timeout 120     --access-logfile -     --error-logfile -
elif [ "$ROLE" = "worker" ]; then
  echo "Starting Celery OCR worker..."
  exec celery -A config worker     --loglevel="${DJANGO_LOG_LEVEL:-info}"     --concurrency="${CELERY_CONCURRENCY:-2}"
else
  echo "Unknown CONTAINER_ROLE: $ROLE"
  exit 1
fi
