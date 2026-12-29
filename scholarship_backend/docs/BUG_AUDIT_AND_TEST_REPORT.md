# Integration Bug Audit & End-to-End Verification Report

## 1. Verified Bugs Identified & Resolved During Integration

| # | Area | Bug Identified | Root Cause | Resolution Applied |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Database Migrations | `relation "users"` & `relation "student_profiles" does not exist` | Missing `migrations/__init__.py` prevented Django from discovering app migrations | Added `migrations/__init__.py` across `apps/` and ran `makemigrations` + `migrate` |
| 2 | Student Profile | Crash on first profile fetch/save for new student | Non-nullable `date_of_birth`, `annual_family_income_inr`, `qualifying_percentage` & no auto-creation | Made optional fields nullable and switched `MyStudentProfileView` to `get_or_create` |
| 3 | Applications | 500 crash when saving a second draft for the same scheme | `UniqueConstraint(fields=["student", "scheme"])` violated on repeat `POST /applications/` | Updated `ApplicationViewSet.create` to update existing `DRAFT` and return `400` if already submitted |
| 4 | Document Upload | `404` on `/applications/<id>/documents/` and `400` on `/submit/` | Frontend posted to legacy mock URL instead of `/documents/upload/` and tried submitting before uploading mandatory docs | Added `DocumentListView` (`GET /documents/?application_id=`), wired `/documents/upload/`, and enforced Save Draft -> Upload -> Submit flow |
| 5 | Frontend Mock Masking | Real Django `400`/`404`/`500` errors silently masked by fake demo records (`Ananya Munda`) | `withMockFallback` caught real API errors and returned `mockDatabase.js` data | Removed `withMockFallback` across API clients and added DRF pagination unwrapping (`res?.results ?? res`) |
| 6 | Duplicate Scrutiny App | Django `models.E028` table collision on `deficiencies` | `apps/verification/` already owned `Deficiency` | Removed duplicate `apps/scrutiny/` and routed `scrutinyApi.js` to `/verification/` |
| 7 | Audit Logs | `Role` column showed `SYSTEM` and `Actor` showed email/UUID | `AuditLogSerializer` omitted `actor_name` and `actor_role` | Added `SerializerMethodField` for `actor_name` and `actor_role` |
| 8 | Fellowships | `404` on logging disbursements & React undefined `.length` crash | Missing `<uuid:pk>/disbursements/` URL and serializer used `disbursement_history` / `institution_name` / `expected_end_date` | Added `FellowshipDisbursementView`, registered route, added `scheme_code`, and normalized fields in `fellowshipApi.js` |
| 9 | Email Report | `AttributeError: 'SchemeDocumentRequirement' has no attribute 'document_name'` & Gmail `SMTPServerDisconnected` | Hardcoded attribute name + empty `EMAIL_HOST_PASSWORD` (`PWD_LEN: 0`) | Added safe `getattr` fallbacks + Port 465 SSL config & App Password verification |
| 10 | Eligibility Rule Engine | `ImportError: Scheme`, `ModuleNotFoundError: apps.eligibility.tasks`, & table collision risk | Model is `ScholarshipScheme`, `apps/schemes` already defines `EligibilityRule`, and `applications/services.py` imports `apps.eligibility.tasks` | Linked `ScholarshipScheme`, set `db_table="eligibility_engine_rules"`, upgraded `EligibilityAssessment` to `ForeignKey`, and added `apps/eligibility/tasks.py` |
| 11 | Notifications | `405 Method Not Allowed` on `PATCH /api/v1/notifications/<id>/read/` | Frontend sent `PATCH` while Django view only implemented `POST` | Supported both `POST` and `PATCH` on mark-as-read view |
| 12 | OCR Extractor Regex | Unit test failure on multi-line field capture | `\s` matched across newlines in `extractor.py` | Replaced `\s` with `[ \t]` (verified 5/5 unit tests passing) |

## 2. Automated Test Verification Status

### Already Executed & Passing in Sandbox
- **AI Document Intelligence Unit Tests (`document_intelligence/tests.py`)**: **5 / 5 PASSED (`OK`)**
- **Eligibility Rule Engine Unit Tests (`apps/eligibility/tests.py`)**: **7 / 7 PASSED (`OK`)**

### To Execute on Your Local PostgreSQL Environment
Run `scripts\verify_all.ps1` in PowerShell inside `scholarship_backend` and record the live output below:

- [ ] `python manage.py check` — 0 issues
- [ ] `python manage.py showmigrations` — all migrations `[X]`
- [ ] `python -m unittest apps.eligibility.tests -v` — 7/7 OK
- [ ] `python manage.py test backend_tests.test_e2e_workflows -v 2` — All 9 workflows + negative tests OK
- [ ] Zero `withMockFallback` or `mockDatabase` imports remaining in `src/api/`
