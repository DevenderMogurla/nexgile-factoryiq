# Nexgile FactoryIQ — Manufacturing Excellence Portal (MVP)

An end-to-end, demo-ready manufacturing excellence portal built with **Angular (standalone + Angular Material)**, **FastAPI**, and **pure hand-written parameterized SQLite SQL** (zero ORM).

---

## Architecture Overview

| Layer | Tech Stack | Highlights |
| --- | --- | --- |
| **Frontend** | Angular 20 (standalone components), Angular Material, Router, HttpClient, Chart.js | Role-based sidenav, global search bar, live notification bell, reactive forms with validation, loading & error states |
| **Backend** | Python FastAPI, Pydantic (validation only), PyJWT, stdlib `sqlite3` + `hashlib.pbkdf2_hmac` | **NO ORM.** All SQL centralized in `backend/db/queries.py` using `?` placeholders |
| **Database** | SQLite (`schema.sql` + `seed.sql`) | 15 normalized tables, CHECK constraints, foreign keys, indexes, 4 analytical VIEWs, and 6 `audit_log` TRIGGERs |

---

## Project Structure

```text
nexgile-factoryiq/
├── backend/
│   ├── main.py                # FastAPI app, CORS (localhost:4200), lifespan DB init, /docs
│   ├── db.py                  # Convenience re-export module
│   ├── db/
│   │   ├── connection.py      # SQLite connection helper (PRAGMA foreign_keys = ON) & init_db()
│   │   └── queries.py         # ALL parameterized SQL queries in one place
│   ├── auth.py                # PBKDF2-SHA256 hashing, JWT auth, role guards, customer scoping
│   ├── schemas.py             # Pydantic request/response validation schemas
│   ├── schema.sql             # DDL: 15 tables, CHECKs, FKs, indexes, 4 VIEWs, 6 TRIGGERs
│   ├── seed.sql               # Realistic manufacturing seed data (relative dates)
│   ├── requirements.txt       # Python dependencies
│   └── routers/
│       ├── auth_router.py
│       ├── dashboard_router.py
│       ├── projects_router.py
│       ├── production_router.py
│       ├── supply_chain_router.py
│       ├── quality_router.py
│       ├── after_sales_router.py
│       ├── search_router.py
│       └── notifications_router.py
├── frontend/                  # Angular Material standalone app
└── README.md
```

---

## Demo Logins

All accounts share the password **`Demo@123`** (stored as salted PBKDF2-SHA256 hashes in `seed.sql`).

| Email | Role | Data Scope | Key Capabilities |
| --- | --- | --- | --- |
| `admin@demo.com` | `admin` | All customers & sites | Full access, create/edit projects, NCR/CAPA, RMAs, audit log |
| `customer1@demo.com` | `customer` | Helios Aerospace Systems only (`customer_id = 1`) | Scoped dashboard, projects, comments, shipments, certs, create RMA |
| `customer2@demo.com` | `customer` | NordicVolt Mobility GmbH only (`customer_id = 2`) | Scoped dashboard, projects, comments, shipments, certs, create RMA |
| `quality@demo.com` | `quality` | All sites | Quality & Compliance (create/update NCR/CAPA), certs, audit log, projects |
| `planner@demo.com` | `planner` | All sites | Create/edit projects, production work orders, supply chain & low stock |
| `service@demo.com` | `service` | All sites | After-sales RMA management (create & update status/resolution), shipments |

> **Tenant Isolation Guarantee:** For `customer` role users, `customer_id = ?` is taken **exclusively from the verified JWT payload** — never from query parameters or request bodies — and enforced directly inside every SQL query (`WHERE (? IS NULL OR customer_id = ?)`).

---

## Quick Start

### 1. Database Setup (`schema.sql` + `seed.sql`)

The backend automatically initializes `backend/factoryiq.db` from `schema.sql` and `seed.sql` on first startup if it does not exist. To create or reset the database manually:

**Using `sqlite3` CLI:**
```bash
cd backend
sqlite3 factoryiq.db < schema.sql
sqlite3 factoryiq.db < seed.sql
```

**Or using Python (no `sqlite3` CLI required):**
```bash
cd backend
python -c "from db import init_db; init_db(force_reset=True)"
```

### 2. Run the Backend (FastAPI)

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API base URL: `http://localhost:8000`
- Interactive Swagger docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### 3. Run the Frontend (Angular)

In a second terminal:

```bash
cd frontend
npm install
npm start
```

Open **`http://localhost:4200`** in your browser. Click any demo login chip on the login page to jump straight in!

---

## SQL Design Notes

### Normalized Schema (15 Tables)
`customers`, `users`, `programs`, `projects`, `milestones`, `work_orders`, `shipments`, `inventory_items`, `ncr_capa`, `certifications`, `rma_cases`, `documents`, `comments`, `notifications`, `audit_log`.

- Foreign keys enforced via `PRAGMA foreign_keys = ON`.
- `CHECK` constraints validate enums (`role`, `status`, `health`, `severity`, `reason_code`), percentage bounds (`0..100`), non-negative quantities/budgets, and enforce `customer_id IS NOT NULL` for `customer` users.
- Seed dates use relative SQLite `date('now', ...)` expressions so delayed milestones, expiring certifications, and delayed shipments remain realistic whenever you run the demo.

### Analytical Views (4 Views)
- **`v_project_health`**: Joins `projects`, `programs`, and `customers` with **pre-aggregated** child subqueries (`milestones`, `work_orders`, `ncr_capa`, `rma_cases`, `shipments`) to prevent join fan-out. Computes `computed_health` (`Green`/`Amber`/`Red`) via SQL `CASE` and `schedule_variance_days`.
- **`v_low_stock`**: Evaluates plant inventory against `safety_stock` and `reorder_point` via `CASE`, exposing `is_low_stock`, `stock_status` (`Critical`/`Low`/`Healthy`), `shortage_qty`, `suggested_order_qty`, and `inventory_value_usd`.
- **`v_cert_expiry`**: Computes `days_to_expiry` and classifies certifications into `Expired`, `Expiring <=30d`, `Expiring <=90d`, or `Valid`.
- **`v_delivery_performance`**: Calculates `on_time_flag` (for On-Time Delivery % KPI), `delay_days`, and `is_delayed` across all shipments.

### Audit Triggers (6 Triggers)
- `trg_projects_insert` / `trg_projects_update`
- `trg_ncr_capa_insert` / `trg_ncr_capa_update`
- `trg_rma_cases_insert` / `trg_rma_cases_update`

Each trigger automatically inserts an immutable snapshot (`old_values` and `new_values` via SQLite `json_object(...)`) into `audit_log`. View live trigger records in the **Quality & Compliance → SQL Audit Log** tab or `GET /audit-log`.

### Indexes
Covering indexes are defined on foreign keys (`customer_id`, `program_id`, `project_id`), multi-column filters (`projects(status, health, site)`, `work_orders(status, site)`, `ncr_capa(status, severity)`, `shipments(status, planned_delivery_date)`), expiry/inventory lookups (`certifications(expiry_date)`, `inventory_items(site, on_hand_qty, reorder_point)`), notifications, and `audit_log`.

### Dynamic Search & Notifications
- `GET /search?q=` executes a single parameterized **`UNION ALL`** SQL query across `projects`, `documents`, `shipments`, `ncr_capa`, and `rma_cases` using `LIKE ?` with JWT customer scoping in every branch.
- `GET /notifications` runs a SQL `INSERT OR IGNORE` **`UNION ALL`** sync from overdue milestones, certifications expiring within 30 days (or expired), and delayed shipments, deduplicated via `dedup_key` so read state persists across refreshes.

---

## Out of Scope / Future Work

The following items are intentionally excluded from this MVP and recommended for subsequent phases:
1. **Real ERP / MES Integration** (SAP, Oracle, Tulip, Ignition OPC-UA connectors)
2. **Binary File Storage** (S3 / Azure Blob / GCS for CAD drawings, PPAP packages, test PDFs)
3. **3D CAD / STEP Model Viewers** (WebGL / Three.js inline preview)
4. **ML Forecasting** (predictive yield drift, anomaly detection, lead-time forecasting)
5. **Email / Webhook Alerting** (SMTP / SendGrid / Teams / Slack notifications for critical NCRs & cert expiry)
6. **PostgreSQL / SQL Server Production Migration** (swap `sqlite3` adapter with `psycopg2` / `pyodbc` and add Alembic/Flyway migrations + refresh tokens)
