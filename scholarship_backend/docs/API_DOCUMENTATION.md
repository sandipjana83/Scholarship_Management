# REST API Documentation (`/api/v1/`)

Interactive OpenAPI / Swagger UI is also available locally at `http://127.0.0.1:8000/api/docs/`.

All authenticated endpoints require:
`Authorization: Bearer <access_token>`

List endpoints return DRF paginated responses:
```json
{ "count": 1, "next": null, "previous": null, "results": [ ... ] }
```

## 1. Authentication (`/api/v1/auth/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register/` | Public | Register a new student account |
| `POST` | `/auth/login/` | Public | Obtain JWT `access` & `refresh` tokens |
| `POST` | `/auth/token/refresh/` | Public | Refresh expired JWT access token |
| `POST` | `/auth/logout/` | Authenticated | Blacklist refresh token |
| `GET` | `/auth/me/` | Authenticated | Current user identity & role |
| `POST` | `/auth/change-password/` | Authenticated | Update account password |

## 2. Student Profile (`/api/v1/students/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET / PATCH` | `/students/me/profile/` | Student | Retrieve or update student profile (auto-creates on first access) |

## 3. Schemes (`/api/v1/schemes/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/schemes/` | Authenticated | List active schemes & mandatory document requirements |
| `POST / PATCH` | `/schemes/` | Admin/Official | Create or toggle configurable schemes (flagged as demonstration data in dev) |

## 4. Applications (`/api/v1/applications/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/applications/` | Owner / Official | List applications (students see only their own) |
| `POST` | `/applications/` | Student | Create or update `DRAFT` application for a scheme (blocks duplicate submitted apps) |
| `POST` | `/applications/<id>/submit/` | Owner Student | Validate all mandatory documents uploaded & submit |
| `POST` | `/applications/<id>/send-report/` | Owner / Official | Email HTML + plain-text application summary to student's registered email & audit-log it |

## 5. Documents & OCR (`/api/v1/documents/` & `/api/v1/document-intelligence/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/documents/?application_id=<id>` | Owner / Official | List uploaded documents for an application |
| `POST` | `/documents/upload/` | Student | Multipart upload (`application`, `requirement`, `file`) |
| `GET` | `/documents/<id>/download/` | Owner / Official | RBAC-protected private document download |
| `POST` | `/document-intelligence/documents/<id>/analyze/` | Official | Run 9-step OCR, extraction, comparison & advisory deficiency detection |
| `GET` | `/document-intelligence/review-queue/` | Official | List AI-analyzed documents awaiting human review |
| `POST` | `/document-intelligence/reports/<id>/decision/` | Official | Record authorized human officer decision (advisory AI never auto-approves) |

## 6. Configurable Eligibility Rule Engine (`/api/v1/eligibility/`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET / POST` | `/eligibility/rule-sets/` | Official | Manage versioned scheme rule sets |
| `POST` | `/eligibility/rule-sets/<id>/dry-run/` | Official | Simulate rules against sample JSON without writing history |
| `GET / POST` | `/eligibility/groups/` | Official | Manage nested `AND` / `OR` condition groups |
| `GET / POST` | `/eligibility/rules/` | Official | Manage equality, numeric, date, and document rules |
| `POST` | `/eligibility/applications/<id>/assess/` | Official | Run assessment & persist immutable history version |
| `GET` | `/eligibility/applications/<id>/assessments/` | Owner / Official | Retrieve full assessment history |

## 7. Scrutiny, Deficiencies, Selection, Fellowships, Notifications, Analytics & Audit
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/verification/documents/<id>/verify/` | Official | Officer document verification decision |
| `POST` | `/verification/applications/<id>/decision/` | Official | Record scrutiny decision or raise deficiency |
| `GET / POST` | `/verification/deficiencies/` | Owner / Official | List/create deficiency notices |
| `POST` | `/verification/deficiencies/<id>/resubmit/` | Student | Submit deficiency response / re-uploaded document |
| `GET / POST` | `/selection/` | Official | Manage selection shortlist & final human awards |
| `GET / POST` | `/fellowships/` | Owner / Official | View fellowship records |
| `POST` | `/fellowships/<id>/disbursements/` | Official | Log DBT stipend disbursement entry |
| `GET` | `/notifications/` | Authenticated | List user notifications |
| `POST / PATCH` | `/notifications/<id>/read/` | Owner | Mark notification as read |
| `GET` | `/analytics/` | Official | Portal KPIs & scheme statistics |
| `GET` | `/audit-logs/` | Official | Read immutable accountability trail |
