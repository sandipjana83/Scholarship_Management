# AI-Powered Tribal Scholarship & Fellowship Management System

A full-stack, role-based scholarship and fellowship management platform designed for transparent application intake, document scrutiny, advisory AI/OCR extraction, configurable rule-based eligibility evaluation, deficiency resolution, and fellowship disbursement tracking (configured with synthetic **NFST-DEMO** and **NOS-DEMO** demonstration schemes).

> **Advisory AI & Demonstration Notice:** All OCR extractions and rule-engine eligibility scorecards are strictly **advisory** to assist human verification officers. The system never automatically declares certificates authentic/fraudulent or makes final selection/rejection decisions. All scheme rules and sample records in this repository are **synthetic demonstration data** and do not represent official Ministry of Tribal Affairs (MoTA) eligibility criteria.

## Project Overview

Managing national-level tribal scholarships and fellowships involves high-volume document verification (caste/ST certificates, income certificates, academic marksheets, admission offers), multi-stage scrutiny, deficiency follow-ups, selection committee review, and post-award stipend tracking. This platform digitizes the end-to-end lifecycle across two dedicated portals:

- **Student Portal:** Scheme discovery, draft/submit applications, versioned PDF/image document uploads, real-time application tracking, timeline view, email application reports, deficiency resubmission, password reset, and notifications.
- **Official & Admin Portal:** Role-based dashboards for Verification Officers, Scheme Administrators, Selection Committee members, and Super Admins, featuring OCR-assisted document scrutiny, configurable eligibility rules, deficiency management, merit/selection decisions, fellowship disbursements, analytics, and immutable audit logs.

## Problem Statement

Traditional scholarship workflows suffer from manual document inspection bottlenecks, inconsistent eligibility checks across academic years, opaque application status for applicants, scattered deficiency follow-ups, and limited auditability. Students often face avoidable rejections due to unreadable scans or missing fields without a structured resubmission loop.

This system solves those gaps by pairing asynchronous OCR document intelligence and a database-driven eligibility rule engine with strict human-in-the-loop governance: incomplete data produces an **Inconclusive** advisory status for officer follow-up rather than automated rejection.

## Key Features

- **Role-Based Access Control (RBAC):** Five distinct roles (`STUDENT`, `VERIFICATION_OFFICER`, `SCHEME_ADMIN`, `SELECTION_COMMITTEE`, `SUPER_ADMIN`) with JWT authentication, refresh token rotation, and object-level ownership checks.
- **End-to-End Application Lifecycle:** Draft saving, validation, final submission, automated tracking codes, status transitions (`DRAFT` -> `SUBMITTED` -> `UNDER_SCRUTINY` -> `DEFICIENCY_RAISED` / `VERIFIED` -> `SHORTLISTED` -> `SELECTED` / `WAITLISTED` / `REJECTED` -> `FELLOWSHIP_ACTIVE`), owner-controlled deletion of non-awarded applications, and HTML/text email reports.
- **Asynchronous Document OCR Pipeline:** Background extraction via Celery + Redis (supporting PaddleOCR with PyMuPDF/OpenCV/Tesseract fallback) with SHA-256 integrity hashing, versioned uploads, extracted field mapping, missing-field flags, and confidence scoring.
- **Configurable Eligibility Rule Engine:** Scheme-scoped JSON/PostgreSQL rules supporting threshold checks, category/degree validation, versioned immutable assessments, and explicit `ELIGIBLE`, `INCONCLUSIVE`, or `NOT_ELIGIBLE` advisory outcomes.
- **Closed-Loop Deficiency Workflow:** Officers raise document deficiencies with due dates; students receive notifications and upload replacement versions; re-verification automatically resolves deficiencies and advances application status.
- **Selection, Fellowship & Disbursement Tracking:** Separates eligibility screening from committee selection, tracks active fellowships, and logs monthly stipend disbursements.
- **Immutable Audit Logging & Security:** Records every verification, deficiency, password reset, email report, and deletion with actor, entity, timestamp, and IP metadata; enforces private document storage and signed/authenticated downloads.

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React |
| **Backend** | Python 3.13, Django 5.1, Django REST Framework, SimpleJWT, `django-cors-headers`, `django-filter` |
| **Database** | PostgreSQL 16 (`psycopg`, `dj-database-url`) |
| **AI / OCR** | PaddleOCR (primary production worker), PyMuPDF, OpenCV, Pillow, Tesseract OCR (lightweight fallback) |
| **Async & Caching** | Celery 5, Redis 7 |
| **Storage & Static** | WhiteNoise (static assets), S3/Cloudflare R2 via `django-storages` (private document storage) |
| **DevOps & Monitoring** | Docker, Docker Compose, Gunicorn, Render (API + Worker), Vercel (Frontend), Sentry |

## System Architecture

The application follows a decoupled client-server architecture with an asynchronous OCR worker tier:

1. **Client Tier (Vercel / Nginx):** React + Vite single-page application communicating over HTTPS with JWT Bearer authentication and automatic token refresh.
2. **API Tier (Render / Gunicorn + Django REST Framework):** Stateless REST API handling RBAC, validation, scheme/rule management, eligibility scoring, email notifications, and audit logging.
3. **Async Worker Tier (Celery + Redis):** Offloads CPU-heavy PDF rasterization and PaddleOCR/Tesseract inference out of the HTTP request-response cycle to prevent request timeouts.
4. **Data & Private Storage Tier:** PostgreSQL stores relational records, versioned eligibility assessments, and immutable audit logs; private S3-compatible object storage (or protected private disk volume) stores applicant documents with zero public read access.

## Database Design

| App / Module | Core Models | Purpose |
| :--- | :--- | :--- |
| `accounts` | `User` | Custom email-based user model with RBAC `role`, `full_name`, and active state |
| `students` | `StudentProfile` | Applicant demographics, academic details, and income metadata (synthetic demo data) |
| `schemes` | `ScholarshipScheme`, `SchemeDocumentRequirement` | Configurable schemes (`NFST-DEMO`, `NOS-DEMO`), deadlines, slots, and required documents |
| `applications` | `Application`, `ApplicationStatusHistory` | Tracking codes, scheme-specific JSON payloads, and auditable status transitions |
| `documents` | `ApplicationDocument`, `OCRResult` | Versioned files, SHA-256 hashes, extracted fields, inconsistencies, and advisory notices |
| `eligibility` | `EligibilityRule`, `EligibilityAssessment` | Versioned PostgreSQL rules and immutable per-run advisory eligibility scorecards |
| `verification` | `DocumentVerification`, `Deficiency` | Officer document decisions, remarks, deficiency due dates, and student resubmissions |
| `fellowships` | `FellowshipRecord` | Active fellowship tenure, institution, monthly stipend, progress reports, and disbursements |
| `notifications` | `Notification` | In-app student/officer alerts for deficiencies, verification, and decisions |
| `audit_logs` | `AuditLog` | Append-only audit trail for compliance and governance |

## Installation Instructions

### Prerequisites

- Python 3.11+ (tested on 3.13)
- Node.js 20+ and npm
- PostgreSQL 15+
- Redis 7+ (optional for local dev; required for Celery production OCR)
- Docker & Docker Compose (optional for one-command containerized startup)

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/tribal-scholarship-management-system.git
cd tribal-scholarship-management-system
```

### 2. Backend Setup (Django + PostgreSQL)

```bash
cd scholarship_backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your local PostgreSQL credentials and a generated SECRET_KEY
python manage.py migrate
python manage.py seed_demo_eligibility_rules
python manage.py createsuperuser
python manage.py runserver
```

### 3. Background OCR Worker (Optional Locally, Required in Production)

```bash
# In a second terminal inside scholarship_backend/ with Redis running:
celery -A config worker --loglevel=info --concurrency=2
```

### 4. Frontend Setup (React + Vite)

```bash
cd ../scholarship-frontend
npm install
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:8000/api/v1
npm run dev
```

### 5. One-Command Docker Compose Startup

```bash
cp scholarship_backend/.env.example scholarship_backend/.env
cp scholarship-frontend/.env.example scholarship-frontend/.env
docker compose up --build
```

## Environment Variables

Never commit real `.env` files. Copy `.env.example` in both directories and supply your own values.

### Backend (`scholarship_backend/.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DJANGO_SETTINGS_MODULE` | Yes (Prod) | `config.settings_prod` in production (`config.settings` locally) |
| `DJANGO_SECRET_KEY` | Yes | 50+ character random cryptographic key |
| `DJANGO_DEBUG` | Yes | `False` in production, `True` in local development |
| `DJANGO_ALLOWED_HOSTS` | Yes | Comma-separated hostnames (e.g., `api.yourdomain.com`) |
| `DATABASE_URL` | Yes | PostgreSQL URI (`postgresql://<user>:<pass>@<host>:5432/<db>`) |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated frontend origins (`https://your-app.vercel.app`) |
| `CSRF_TRUSTED_ORIGINS` | Yes | Comma-separated trusted HTTPS origins |
| `FRONTEND_URL` | Yes | Base URL used in password reset email links |
| `CELERY_BROKER_URL` | Prod | Redis URL (`redis://<host>:6379/0`) |
| `CELERY_RESULT_BACKEND` | Prod | Redis URL (`redis://<host>:6379/1`) |
| `OCR_ENGINE` | Optional | `paddleocr` (production worker) or `tesseract` (lightweight fallback) |
| `USE_S3_STORAGE` | Prod | `True` to store private documents in S3 / Cloudflare R2 |
| `AWS_STORAGE_BUCKET_NAME` | If S3 | Private bucket name (block all public access) |
| `AWS_S3_ENDPOINT_URL` | If R2/MinIO | Custom S3-compatible endpoint URL |
| `AWS_ACCESS_KEY_ID` | If S3 | Storage access key (inject via secrets manager) |
| `AWS_SECRET_ACCESS_KEY` | If S3 | Storage secret key (inject via secrets manager) |
| `EMAIL_HOST` / `EMAIL_PORT` | Optional | SMTP host (e.g., `smtp.gmail.com`) and port (`465` SSL or `587` TLS) |
| `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` | Optional | SMTP username and app password (never commit) |
| `SENTRY_DSN` | Optional | Sentry DSN for production error monitoring |

### Frontend (`scholarship-frontend/.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Yes | Backend API base URL (e.g., `https://api.yourdomain.com/api/v1`) |

## API Documentation

All protected endpoints require `Authorization: Bearer <access_token>`.

| Group | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/register/` | Public | Register a new student account |
| **Auth** | `POST /api/v1/auth/login/` | Public | Obtain JWT access & refresh tokens |
| **Auth** | `POST /api/v1/auth/token/refresh/` | Public | Rotate/refresh JWT access token |
| **Auth** | `POST /api/v1/auth/password-reset/` | Public | Send password reset email link |
| **Auth** | `POST /api/v1/auth/password-reset-confirm/` | Public | Confirm token and update password |
| **Auth** | `POST /api/v1/auth/change-password/` | Authenticated | Change current user password |
| **Schemes** | `GET /api/v1/schemes/` | Authenticated | List active demonstration schemes & requirements |
| **Applications** | `GET, POST /api/v1/applications/` | Owner / Official | List applications or create/update a draft |
| **Applications** | `DELETE /api/v1/applications/<id>/` | Owner / Super Admin | Delete non-awarded application with audit log |
| **Applications** | `POST /api/v1/applications/<id>/submit/` | Student Owner | Submit completed application for scrutiny |
| **Applications** | `POST /api/v1/applications/<id>/send-report/` | Owner / Official | Email HTML/text status report to applicant |
| **Documents** | `GET, POST /api/v1/documents/` | Owner / Official | List or upload versioned PDF/image documents |
| **Documents** | `GET /api/v1/documents/<id>/download/` | Owner / Official | Authenticated download of private document |
| **Verification** | `POST /api/v1/verification/documents/<id>/verify/` | Officer | Mark document `VERIFIED`, `DEFICIENT`, or `REJECTED` |
| **Verification** | `GET /api/v1/verification/deficiencies/` | Owner / Official | List open, resubmitted, and resolved deficiencies |
| **Verification** | `POST /api/v1/verification/deficiencies/<id>/resubmit/` | Student Owner | Upload corrected document (`multipart/form-data`) |
| **Verification** | `POST /api/v1/verification/deficiencies/<id>/resolve/` | Officer | Mark deficiency resolved |
| **Eligibility** | `GET /api/v1/eligibility/applications/<id>/assessments/` | Owner / Official | View versioned advisory eligibility scorecards |
| **Eligibility** | `POST /api/v1/eligibility/applications/<id>/assess/` | Official | Run configurable rule-engine evaluation |
| **Selection** | `POST /api/v1/selection/<application_id>/decide/` | Committee | Record final selection decision (`SELECTED`, `WAITLISTED`, `REJECTED`) |
| **Fellowships** | `GET /api/v1/fellowships/` | Owner / Admin | View active fellowship records |
| **Fellowships** | `POST /api/v1/fellowships/<id>/disbursements/` | Admin | Record stipend disbursement |
| **Analytics & Audit** | `GET /api/v1/analytics/overview/` | Official | Aggregated portal metrics and funnel counts |
| **Analytics & Audit** | `GET /api/v1/audit-logs/` | Admin | Paginated immutable audit log |

## Screenshots

Store synthetic demonstration screenshots inside `docs/screenshots/` (never capture real personal identity documents) and link them here:

| View | Preview |
| :--- | :--- |
| **Public Landing & Scheme Portal** | `![Landing Page](docs/screenshots/01-landing-page.png)` |
| **Student Dashboard & Application Tracking** | `![Application Tracking](docs/screenshots/02-student-tracking.png)` |
| **Document Verification & Advisory OCR Panel** | `![Document Verification](docs/screenshots/03-officer-ocr-verification.png)` |
| **Configurable Eligibility Scorecard** | `![Eligibility Review](docs/screenshots/04-eligibility-scorecard.png)` |
| **Deficiency Resolution Workflow** | `![Deficiency Management](docs/screenshots/05-deficiency-workflow.png)` |
| **Analytics & Audit Log Console** | `![Analytics Dashboard](docs/screenshots/06-analytics-audit.png)` |

## AI / OCR Implementation Details

- **Asynchronous Execution:** Document uploads commit to PostgreSQL first, then enqueue a Celery task (`process_document_ocr_task`) via `transaction.on_commit` so uploads return immediately without blocking Gunicorn workers.
- **Multi-Stage Extraction:** Digital PDFs extract text directly via PyMuPDF; scanned PDFs and images are rasterized at 200 DPI, preprocessed (grayscale, CLAHE contrast normalization, adaptive thresholding), and processed via **PaddleOCR** (with **Tesseract** fallback when running on memory-constrained environments).
- **Structured Field Parsing:** Regex and fuzzy name-matching (`SequenceMatcher`) extract certificate numbers, annual income figures, percentage/CGPA scores, issue dates, and ST category markers, flagging missing fields and cross-field discrepancies.
- **Strict Human-in-the-Loop Guardrails:**
  - Every `OCRResult` carries an explicit advisory notice.
  - Missing or low-confidence fields trigger an **Inconclusive** eligibility assessment for officer review—never an automated rejection.
  - Eligibility assessment is decoupled from final Selection Committee decisions.

## Future Improvements

- **DigiLocker / NAD Integration:** Optional verified-credential fetch via official government APIs instead of manual PDF uploads.
- **Multilingual OCR Support:** Expanded Devanagari and regional script recognition packs in PaddleOCR for state-issued certificates.
- **PFMS / DBT Disbursement Bridge:** Automated bank account validation and disbursement status reconciliation.
- **Automated Anomaly Dashboards:** Cross-application duplicate document SHA-256 alerting for fraud-prevention review (advisory only).
- **CI/CD Pipeline:** GitHub Actions workflow running `pytest`/Django E2E tests, `eslint`, Vite production build checks, and container vulnerability scanning on every pull request.
