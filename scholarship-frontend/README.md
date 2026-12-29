# AI-Powered Tribal Scholarship & Fellowship Management System (Frontend)

Production-style React.js + Vite + Tailwind CSS portal designed for the Ministry of Tribal Affairs (MoTA) scholarship and fellowship workflows (including configurable demonstration setups for **NFST** and **NOS**).

## Tech Stack
- **React 18 + Vite** (JavaScript)
- **Tailwind CSS** (Government digital portal & minimal SaaS design system)
- **React Router v6** (Protected & role-based routes)
- **Axios** (JWT bearer attachment + automatic 401 refresh interceptor)
- **Recharts** (Admin analytics & reporting charts)
- **Lucide React** (Accessible vector icons)

## Running Locally

```bash
# 1. Unzip and enter the project folder
cd mota-scholarship-frontend

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env

# 4. Start the Vite development server
npm run dev
```

Open **http://localhost:5173** in your browser.

## Connecting to Django Backend vs. Demo Mode
- By default, `VITE_USE_MOCK_FALLBACK=true` in `.env.example`. Every API service in `src/api/` first attempts to call the real Django REST endpoint (`VITE_API_BASE_URL`). If the Django backend is not running locally yet, it automatically uses a stateful `localStorage`-backed demonstration store so you can test every single Student and Admin workflow end-to-end.
- When your Django REST Framework backend is running on `http://localhost:8000`, set `VITE_USE_MOCK_FALLBACK=false` in `.env` to enforce live backend requests only.

## Demo Login Accounts (for Local Testing)
| Role | Email | Password | Portal |
|---|---|---|---|
| Student | `ananya.munda@student.edu.in` | `Demo@1234` | `/login` |
| Document Verification Officer | `officer.verma@mota.gov.in` | `Admin@1234` | `/admin/login` |
| Scheme Administrator | `scheme.admin@mota.gov.in` | `Admin@1234` | `/admin/login` |
| Selection Committee Member | `committee.rao@mota.gov.in` | `Admin@1234` | `/admin/login` |
| Super Administrator | `super.admin@mota.gov.in` | `Admin@1234` | `/admin/login` |

## Important Governance Note
- All NFST and NOS eligibility rules and documents included in the local demo store are **demonstration data** (`is_demo_config: true`) and can be modified dynamically in the Eligibility Rule Configuration module.
- AI OCR and eligibility findings are strictly displayed as **advisory recommendations**. Authorized officers retain full control over verification and selection decisions.
