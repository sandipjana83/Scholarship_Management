# GitHub Packaging, Commit Strategy & Live Demo Structure

## 1. Professional GitHub Repository Description (<= 160 chars)

> Role-based tribal scholarship & fellowship platform with React, Django REST Framework, PostgreSQL, async OCR verification, and configurable eligibility rules.

## 2. Recommended GitHub Repository Topics

Add these topics in **Repository -> About -> Topics**:

`django-rest-framework` `react` `vite` `postgresql` `tailwindcss` `paddleocr` `celery` `redis` `jwt-authentication` `rbac` `govtech` `scholarship-management` `document-verification` `full-stack`

## 3. Clean Commit Strategy (Conventional Commits)

Use atomic, descriptive commits following `<type>(<scope>): <summary>`:

| Prefix | When to Use | Example |
| :--- | :--- | :--- |
| `feat` | New user-facing feature | `feat(auth): add email-based password reset for student and official portals` |
| `fix` | Bug fix | `fix(verification): auto-transition application to VERIFIED once all docs pass` |
| `refactor` | Code cleanup without behavior change | `refactor(api): remove mock fallbacks and unwrap DRF pagination` |
| `test` | Unit or E2E tests | `test(e2e): add 11-workflow integration suite covering RBAC and OCR` |
| `chore` | DevOps, Docker, dependencies | `chore(deploy): add production settings, Dockerfile, render.yaml, and vercel.json` |
| `docs` | README, API docs, architecture | `docs(readme): add architecture overview, env table, and demo walkthrough` |

**Branch Workflow:**
- `main`: Protected production branch (always deployable).
- `develop`: Integration branch for testing new features together.
- `feat/<topic>` or `fix/<topic>`: Short-lived feature branches merged via Pull Request.

**Pre-Push Secret Check (Run before every push):**
```bash
git status
git grep -i "EMAIL_HOST_PASSWORD" -- ':!*.example' ':!*.md'
```

## 4. Professional Project Demonstration Structure (5-Minute Walkthrough)

Use **synthetic demonstration accounts and sample PDFs only** (never real identity documents):

1. **Problem & Ethics Framing (30s):** Show the landing page and highlight the core design principle—AI/OCR and eligibility rules are strictly advisory, keeping verification officers in control.
2. **Student Application Flow (60s):** Log in as a synthetic student, apply for `NFST-DEMO` or `NOS-DEMO`, upload synthetic PDFs, and submit to generate a tracking code.
3. **Async OCR & Officer Scrutiny (90s):** Switch to the Verification Officer portal, inspect extracted OCR fields and confidence scores, raise a deficiency on one document, and show the instant notification on the student portal.
4. **Closed-Loop Resubmission & Eligibility Engine (60s):** Re-upload a clearer synthetic PDF as the student, approve it as the officer (watching the status automatically update to `VERIFIED`), and run the configurable PostgreSQL eligibility scorecard.
5. **Selection, Fellowship & Governance (60s):** Record a committee selection decision, log a fellowship stipend disbursement, trigger an Email Application Report, and finish on the immutable Audit Logs & Analytics dashboard.
