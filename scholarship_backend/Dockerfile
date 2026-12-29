FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1     PYTHONUNBUFFERED=1     PIP_NO_CACHE_DIR=1

WORKDIR /app

# System libraries for OpenCV, PaddleOCR/Tesseract, PDF rasterization, and PostgreSQL
RUN apt-get update && apt-get install -y --no-install-recommends     build-essential     libpq-dev     libgl1     libglib2.0-0     libgomp1     poppler-utils     tesseract-ocr     tesseract-ocr-eng     && rm -rf /var/lib/apt/lists/*

COPY requirements.txt requirements-prod.txt ./
RUN pip install --upgrade pip &&     pip install -r requirements.txt &&     pip install -r requirements-prod.txt

COPY . .

RUN chmod +x /app/entrypoint.sh &&     adduser --disabled-password --gecos "" appuser &&     mkdir -p /app/staticfiles /app/private_media &&     chown -R appuser:appuser /app

USER appuser

EXPOSE 8000

ENTRYPOINT ["/app/entrypoint.sh"]
