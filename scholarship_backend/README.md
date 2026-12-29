# AI-Powered Tribal Scholarship & Fellowship Management System (Backend)

Production-style Django + Django REST Framework backend for Ministry of Tribal Affairs (MoTA) scholarship and fellowship administration (with configurable NFST and NOS demonstration schemes).

## Quick Start (Local Development)

1. **Create a virtual environment and install dependencies**
   ```bash
   python -m venv venv
   source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

3. **Start PostgreSQL and Redis (via Docker)**
   ```bash
   docker compose up -d
   ```

4. **Run database migrations and seed demonstration NFST/NOS schemes**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py seed_demo_schemes
   python manage.py createsuperuser
   ```

5. **Run the API server and Celery worker**
   ```bash
   python manage.py runserver
   # In a second terminal:
   celery -A config worker -l info
   ```

6. **Explore Interactive API Docs**
   - Swagger UI: `http://127.0.0.1:8000/api/docs/`
   - OpenAPI Schema: `http://127.0.0.1:8000/api/schema/`

7. **Run Unit Tests**
   ```bash
   python manage.py test
   ```
