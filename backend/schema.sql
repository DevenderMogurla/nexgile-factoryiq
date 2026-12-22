-- ============================================================================
-- Nexgile FactoryIQ Manufacturing Excellence Portal - SQLite Schema
-- Pure SQL DDL with primary keys, foreign keys, CHECK constraints, indexes,
-- analytical VIEWs, and audit_log TRIGGERs.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- Clean drop order for repeatable initialization
DROP TRIGGER IF EXISTS trg_projects_insert;
DROP TRIGGER IF EXISTS trg_projects_update;
DROP TRIGGER IF EXISTS trg_ncr_capa_insert;
DROP TRIGGER IF EXISTS trg_ncr_capa_update;
DROP TRIGGER IF EXISTS trg_rma_cases_insert;
DROP TRIGGER IF EXISTS trg_rma_cases_update;

DROP VIEW IF EXISTS v_delivery_performance;
DROP VIEW IF EXISTS v_cert_expiry;
DROP VIEW IF EXISTS v_low_stock;
DROP VIEW IF EXISTS v_project_health;

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS rma_cases;
DROP TABLE IF EXISTS certifications;
DROP TABLE IF EXISTS ncr_capa;
DROP TABLE IF EXISTS inventory_items;
DROP TABLE IF EXISTS shipments;
DROP TABLE IF EXISTS work_orders;
DROP TABLE IF EXISTS milestones;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS programs;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS customers;

-- 1. Customers
CREATE TABLE customers (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT    NOT NULL UNIQUE,
    name            TEXT    NOT NULL,
    industry        TEXT    NOT NULL,
    region          TEXT    NOT NULL,
    tier            TEXT    NOT NULL DEFAULT 'Standard'
                    CHECK (tier IN ('Strategic', 'Enterprise', 'Standard')),
    primary_contact TEXT    NOT NULL,
    contact_email   TEXT    NOT NULL,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 2. Users (Role-based access & tenant isolation via customer_id)
CREATE TABLE users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    email           TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    full_name       TEXT    NOT NULL,
    password_hash   TEXT    NOT NULL,
    role            TEXT    NOT NULL
                    CHECK (role IN ('admin', 'customer', 'planner', 'quality', 'service')),
    customer_id     INTEGER,
    site            TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    CHECK (
        (role = 'customer' AND customer_id IS NOT NULL)
        OR (role != 'customer')
    )
);

-- 3. Programs (portfolio grouping per customer)
CREATE TABLE programs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT    NOT NULL UNIQUE,
    customer_id     INTEGER NOT NULL,
    name            TEXT    NOT NULL,
    description     TEXT,
    site            TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Planning', 'Active', 'On Hold', 'Completed')),
    start_date      TEXT    NOT NULL,
    target_end_date TEXT    NOT NULL,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 4. Projects
CREATE TABLE projects (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT    NOT NULL UNIQUE,
    program_id      INTEGER NOT NULL,
    customer_id     INTEGER NOT NULL,
    name            TEXT    NOT NULL,
    description     TEXT,
    site            TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Planning'
                    CHECK (status IN ('Planning', 'Active', 'On Hold', 'Completed', 'Cancelled')),
    health          TEXT    NOT NULL DEFAULT 'Green'
                    CHECK (health IN ('Green', 'Amber', 'Red')),
    owner_name      TEXT    NOT NULL,
    budget_usd      REAL    NOT NULL DEFAULT 0 CHECK (budget_usd >= 0),
    actual_cost_usd REAL    NOT NULL DEFAULT 0 CHECK (actual_cost_usd >= 0),
    planned_start   TEXT    NOT NULL,
    planned_end     TEXT    NOT NULL,
    actual_start    TEXT,
    actual_end      TEXT,
    completion_pct  REAL    NOT NULL DEFAULT 0 CHECK (completion_pct >= 0 AND completion_pct <= 100),
    yield_pct       REAL    NOT NULL DEFAULT 100 CHECK (yield_pct >= 0 AND yield_pct <= 100),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (program_id)  REFERENCES programs(id)  ON DELETE RESTRICT,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 5. Milestones
CREATE TABLE milestones (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    name            TEXT    NOT NULL,
    phase           TEXT    NOT NULL
                    CHECK (phase IN ('EVT', 'DVT', 'PVT', 'PPAP', 'NPI', 'Ramp', 'Handover')),
    owner_name      TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Pending'
                    CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Delayed')),
    planned_date    TEXT    NOT NULL,
    actual_date     TEXT,
    completion_pct  REAL    NOT NULL DEFAULT 0 CHECK (completion_pct >= 0 AND completion_pct <= 100),
    notes           TEXT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 6. Work Orders (Production floor execution)
CREATE TABLE work_orders (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    wo_number       TEXT    NOT NULL UNIQUE,
    project_id      INTEGER NOT NULL,
    customer_id     INTEGER NOT NULL,
    part_number     TEXT    NOT NULL,
    part_name       TEXT    NOT NULL,
    site            TEXT    NOT NULL,
    production_line TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Planned'
                    CHECK (status IN ('Planned', 'Released', 'In Progress', 'Completed', 'On Hold')),
    planned_qty     INTEGER NOT NULL CHECK (planned_qty > 0),
    completed_qty   INTEGER NOT NULL DEFAULT 0 CHECK (completed_qty >= 0),
    scrap_qty       INTEGER NOT NULL DEFAULT 0 CHECK (scrap_qty >= 0),
    yield_pct       REAL    NOT NULL DEFAULT 100 CHECK (yield_pct >= 0 AND yield_pct <= 100),
    planned_start   TEXT    NOT NULL,
    planned_end     TEXT    NOT NULL,
    actual_start    TEXT,
    actual_end      TEXT,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id)  REFERENCES projects(id)  ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 7. Shipments (Logistics & delivery tracking)
CREATE TABLE shipments (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    tracking_number       TEXT    NOT NULL UNIQUE,
    project_id            INTEGER NOT NULL,
    customer_id           INTEGER NOT NULL,
    carrier               TEXT    NOT NULL,
    origin_site           TEXT    NOT NULL,
    destination           TEXT    NOT NULL,
    status                TEXT    NOT NULL DEFAULT 'Preparing'
                          CHECK (status IN ('Preparing', 'In Transit', 'Customs', 'Delivered', 'Delayed')),
    qty                   INTEGER NOT NULL CHECK (qty > 0),
    planned_ship_date     TEXT    NOT NULL,
    actual_ship_date      TEXT,
    planned_delivery_date TEXT    NOT NULL,
    actual_delivery_date  TEXT,
    notes                 TEXT,
    FOREIGN KEY (project_id)  REFERENCES projects(id)  ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 8. Inventory Items (Plant raw materials & components)
CREATE TABLE inventory_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    sku             TEXT    NOT NULL UNIQUE,
    part_name       TEXT    NOT NULL,
    category        TEXT    NOT NULL,
    site            TEXT    NOT NULL,
    warehouse_bin   TEXT    NOT NULL,
    unit            TEXT    NOT NULL DEFAULT 'EA',
    on_hand_qty     INTEGER NOT NULL DEFAULT 0 CHECK (on_hand_qty >= 0),
    reorder_point   INTEGER NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
    safety_stock    INTEGER NOT NULL DEFAULT 0 CHECK (safety_stock >= 0),
    unit_cost_usd   REAL    NOT NULL DEFAULT 0 CHECK (unit_cost_usd >= 0),
    supplier_name   TEXT    NOT NULL,
    lead_time_days  INTEGER NOT NULL DEFAULT 14 CHECK (lead_time_days >= 0),
    last_updated    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 9. NCR / CAPA (Non-Conformance Reports & Corrective/Preventive Actions)
CREATE TABLE ncr_capa (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    ncr_number        TEXT    NOT NULL UNIQUE,
    project_id        INTEGER NOT NULL,
    customer_id       INTEGER NOT NULL,
    work_order_id     INTEGER,
    title             TEXT    NOT NULL,
    description       TEXT    NOT NULL,
    site              TEXT    NOT NULL,
    severity          TEXT    NOT NULL
                      CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    status            TEXT    NOT NULL DEFAULT 'Open'
                      CHECK (status IN ('Open', 'Containment', 'Root Cause Analysis', 'CAPA Implemented', 'Closed')),
    root_cause        TEXT,
    containment_action TEXT,
    corrective_action TEXT,
    owner_name        TEXT    NOT NULL,
    due_date          TEXT    NOT NULL,
    closed_date       TEXT,
    created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at        TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id)    REFERENCES projects(id)    ON DELETE CASCADE,
    FOREIGN KEY (customer_id)   REFERENCES customers(id)   ON DELETE RESTRICT,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE SET NULL
);

-- 10. Certifications (Compliance & Quality Management Standards)
CREATE TABLE certifications (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    cert_number     TEXT    NOT NULL UNIQUE,
    name            TEXT    NOT NULL,
    standard        TEXT    NOT NULL,
    site            TEXT    NOT NULL,
    issuing_body    TEXT    NOT NULL,
    customer_id     INTEGER,
    scope           TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active', 'Expiring Soon', 'Expired', 'Pending Renewal')),
    issue_date      TEXT    NOT NULL,
    expiry_date     TEXT    NOT NULL,
    last_audit_date TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- 11. RMA Cases (After-Sales Return Merchandise Authorization)
CREATE TABLE rma_cases (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    rma_number      TEXT    NOT NULL UNIQUE,
    project_id      INTEGER NOT NULL,
    customer_id     INTEGER NOT NULL,
    serial_number   TEXT    NOT NULL,
    part_number     TEXT    NOT NULL,
    product_name    TEXT    NOT NULL,
    reason_code     TEXT    NOT NULL
                    CHECK (reason_code IN ('DOA', 'DEFECT', 'DAMAGE_IN_TRANSIT', 'CALIBRATION', 'WEAR', 'SOFTWARE', 'OTHER')),
    severity        TEXT    NOT NULL DEFAULT 'Medium'
                    CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    status          TEXT    NOT NULL DEFAULT 'Requested'
                    CHECK (status IN ('Requested', 'Approved', 'Received', 'In Repair', 'Replaced', 'Closed', 'Rejected')),
    warranty_flag   INTEGER NOT NULL DEFAULT 1 CHECK (warranty_flag IN (0, 1)),
    qty             INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
    description     TEXT    NOT NULL,
    resolution      TEXT,
    site            TEXT    NOT NULL,
    opened_date     TEXT    NOT NULL DEFAULT (date('now')),
    closed_date     TEXT,
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id)  REFERENCES projects(id)  ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 12. Documents (Metadata only; binary storage is out of scope for MVP)
CREATE TABLE documents (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    customer_id     INTEGER NOT NULL,
    doc_number      TEXT    NOT NULL UNIQUE,
    title           TEXT    NOT NULL,
    doc_type        TEXT    NOT NULL
                    CHECK (doc_type IN ('Specification', 'CAD Drawing', 'Test Report', 'PPAP', 'Inspection', 'Manual', 'Contract')),
    version         TEXT    NOT NULL DEFAULT '1.0',
    uploaded_by     TEXT    NOT NULL,
    file_name       TEXT    NOT NULL,
    file_size_kb    INTEGER NOT NULL DEFAULT 0 CHECK (file_size_kb >= 0),
    uploaded_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id)  REFERENCES projects(id)  ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- 13. Comments (Project collaboration thread)
CREATE TABLE comments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    user_id         INTEGER NOT NULL,
    author_name     TEXT    NOT NULL,
    author_role     TEXT    NOT NULL,
    body            TEXT    NOT NULL CHECK (length(trim(body)) > 0),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
);

-- 14. Notifications (Alert feed with SQL deduplication key)
CREATE TABLE notifications (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER,
    customer_id     INTEGER,
    target_role     TEXT,
    notif_type      TEXT    NOT NULL
                    CHECK (notif_type IN ('milestone_delay', 'cert_expiry', 'shipment_delay', 'ncr_alert', 'rma_update', 'system')),
    severity        TEXT    NOT NULL DEFAULT 'warning'
                    CHECK (severity IN ('info', 'warning', 'critical')),
    title           TEXT    NOT NULL,
    message         TEXT    NOT NULL,
    entity_type     TEXT    NOT NULL,
    entity_id       INTEGER NOT NULL,
    is_read         INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
    dedup_key       TEXT    UNIQUE,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- 15. Audit Log (Populated exclusively by SQLite triggers)
CREATE TABLE audit_log (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    table_name      TEXT    NOT NULL,
    record_id       INTEGER NOT NULL,
    action          TEXT    NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    summary         TEXT    NOT NULL,
    old_values      TEXT,
    new_values      TEXT,
    changed_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================================
-- INDEXES (Foreign keys, filter columns, sorting & search helpers)
-- ============================================================================

CREATE INDEX idx_users_customer_id         ON users(customer_id);
CREATE INDEX idx_users_role                ON users(role);

CREATE INDEX idx_programs_customer_id      ON programs(customer_id);

CREATE INDEX idx_projects_customer_id      ON projects(customer_id);
CREATE INDEX idx_projects_program_id       ON projects(program_id);
CREATE INDEX idx_projects_filters          ON projects(status, health, site);

CREATE INDEX idx_milestones_project_id     ON milestones(project_id);
CREATE INDEX idx_milestones_status_date    ON milestones(status, planned_date);

CREATE INDEX idx_work_orders_project_id    ON work_orders(project_id);
CREATE INDEX idx_work_orders_customer_id   ON work_orders(customer_id);
CREATE INDEX idx_work_orders_status_site   ON work_orders(status, site);

CREATE INDEX idx_shipments_project_id      ON shipments(project_id);
CREATE INDEX idx_shipments_customer_id     ON shipments(customer_id);
CREATE INDEX idx_shipments_status_dates    ON shipments(status, planned_delivery_date);

CREATE INDEX idx_inventory_site_qty        ON inventory_items(site, on_hand_qty, reorder_point);

CREATE INDEX idx_ncr_project_id            ON ncr_capa(project_id);
CREATE INDEX idx_ncr_customer_id           ON ncr_capa(customer_id);
CREATE INDEX idx_ncr_status_severity       ON ncr_capa(status, severity);

CREATE INDEX idx_certs_expiry_date         ON certifications(expiry_date);
CREATE INDEX idx_certs_customer_id         ON certifications(customer_id);

CREATE INDEX idx_rma_project_id            ON rma_cases(project_id);
CREATE INDEX idx_rma_customer_id           ON rma_cases(customer_id);
CREATE INDEX idx_rma_status                ON rma_cases(status);

CREATE INDEX idx_documents_project_id      ON documents(project_id);
CREATE INDEX idx_documents_customer_id     ON documents(customer_id);

CREATE INDEX idx_comments_project_id       ON comments(project_id);

CREATE INDEX idx_notifications_scope       ON notifications(customer_id, is_read, created_at DESC);
CREATE INDEX idx_audit_log_entity          ON audit_log(table_name, record_id, changed_at DESC);

-- ============================================================================
-- ANALYTICAL VIEWS (Reusable reports using JOINs, CTEs/subqueries, CASE)
-- ============================================================================

-- View 1: Portfolio Project Health with live operational rollups (no join fan-out)
CREATE VIEW v_project_health AS
SELECT
    p.id,
    p.code,
    p.name,
    p.description,
    p.program_id,
    pr.code AS program_code,
    pr.name AS program_name,
    p.customer_id,
    c.code  AS customer_code,
    c.name  AS customer_name,
    p.site,
    p.status,
    p.health,
    p.owner_name,
    p.budget_usd,
    p.actual_cost_usd,
    p.planned_start,
    p.planned_end,
    p.actual_start,
    p.actual_end,
    p.completion_pct,
    p.yield_pct,
    COALESCE(ms.total_milestones, 0)   AS total_milestones,
    COALESCE(ms.delayed_milestones, 0) AS delayed_milestones,
    COALESCE(wo.total_wos, 0)          AS total_wos,
    COALESCE(wo.active_wos, 0)         AS active_wos,
    COALESCE(nc.open_ncrs, 0)          AS open_ncrs,
    COALESCE(nc.critical_ncrs, 0)      AS critical_ncrs,
    COALESCE(rm.open_rmas, 0)          AS open_rmas,
    COALESCE(sh.delayed_shipments, 0)  AS delayed_shipments,
    CASE
        WHEN COALESCE(nc.critical_ncrs, 0) > 0
          OR COALESCE(ms.delayed_milestones, 0) >= 2
          OR COALESCE(sh.delayed_shipments, 0) >= 2
          OR p.yield_pct < 92.0
            THEN 'Red'
        WHEN COALESCE(nc.open_ncrs, 0) >= 1
          OR COALESCE(ms.delayed_milestones, 0) = 1
          OR COALESCE(sh.delayed_shipments, 0) = 1
          OR p.yield_pct < 96.0
          OR (p.budget_usd > 0 AND p.actual_cost_usd > p.budget_usd * 1.05)
            THEN 'Amber'
        ELSE 'Green'
    END AS computed_health,
    CAST(
        julianday(COALESCE(p.actual_end, date('now'))) - julianday(p.planned_end)
        AS INTEGER
    ) AS schedule_variance_days,
    p.created_at,
    p.updated_at
FROM projects p
JOIN programs pr  ON pr.id = p.program_id
JOIN customers c  ON c.id  = p.customer_id
LEFT JOIN (
    SELECT
        project_id,
        COUNT(*) AS total_milestones,
        SUM(CASE WHEN status = 'Delayed'
                   OR (status != 'Completed' AND planned_date < date('now'))
                 THEN 1 ELSE 0 END) AS delayed_milestones
    FROM milestones
    GROUP BY project_id
) ms ON ms.project_id = p.id
LEFT JOIN (
    SELECT
        project_id,
        COUNT(*) AS total_wos,
        SUM(CASE WHEN status IN ('Released', 'In Progress') THEN 1 ELSE 0 END) AS active_wos
    FROM work_orders
    GROUP BY project_id
) wo ON wo.project_id = p.id
LEFT JOIN (
    SELECT
        project_id,
        SUM(CASE WHEN status != 'Closed' THEN 1 ELSE 0 END) AS open_ncrs,
        SUM(CASE WHEN status != 'Closed' AND severity = 'Critical' THEN 1 ELSE 0 END) AS critical_ncrs
    FROM ncr_capa
    GROUP BY project_id
) nc ON nc.project_id = p.id
LEFT JOIN (
    SELECT
        project_id,
        SUM(CASE WHEN status NOT IN ('Closed', 'Rejected') THEN 1 ELSE 0 END) AS open_rmas
    FROM rma_cases
    GROUP BY project_id
) rm ON rm.project_id = p.id
LEFT JOIN (
    SELECT
        project_id,
        SUM(CASE WHEN status = 'Delayed'
                   OR (status != 'Delivered' AND planned_delivery_date < date('now'))
                 THEN 1 ELSE 0 END) AS delayed_shipments
    FROM shipments
    GROUP BY project_id
) sh ON sh.project_id = p.id;

-- View 2: Inventory Low-Stock Report
CREATE VIEW v_low_stock AS
SELECT
    i.id,
    i.sku,
    i.part_name,
    i.category,
    i.site,
    i.warehouse_bin,
    i.unit,
    i.on_hand_qty,
    i.reorder_point,
    i.safety_stock,
    i.unit_cost_usd,
    i.supplier_name,
    i.lead_time_days,
    i.last_updated,
    CASE WHEN i.on_hand_qty <= i.reorder_point THEN 1 ELSE 0 END AS is_low_stock,
    CASE
        WHEN i.on_hand_qty <= i.safety_stock  THEN 'Critical'
        WHEN i.on_hand_qty <= i.reorder_point THEN 'Low'
        ELSE 'Healthy'
    END AS stock_status,
    CASE
        WHEN i.on_hand_qty < i.reorder_point THEN (i.reorder_point - i.on_hand_qty)
        ELSE 0
    END AS shortage_qty,
    CASE
        WHEN i.on_hand_qty <= i.reorder_point THEN (i.reorder_point * 2 - i.on_hand_qty)
        ELSE 0
    END AS suggested_order_qty,
    ROUND(i.on_hand_qty * i.unit_cost_usd, 2) AS inventory_value_usd
FROM inventory_items i;

-- View 3: Certification Expiry Tracker
CREATE VIEW v_cert_expiry AS
SELECT
    c.id,
    c.cert_number,
    c.name,
    c.standard,
    c.site,
    c.issuing_body,
    c.customer_id,
    cu.name AS customer_name,
    c.scope,
    c.status,
    c.issue_date,
    c.expiry_date,
    c.last_audit_date,
    CAST(julianday(c.expiry_date) - julianday(date('now')) AS INTEGER) AS days_to_expiry,
    CASE
        WHEN julianday(c.expiry_date) < julianday(date('now'))            THEN 'Expired'
        WHEN julianday(c.expiry_date) - julianday(date('now')) <= 30    THEN 'Expiring <=30d'
        WHEN julianday(c.expiry_date) - julianday(date('now')) <= 90    THEN 'Expiring <=90d'
        ELSE 'Valid'
    END AS expiry_bucket
FROM certifications c
LEFT JOIN customers cu ON cu.id = c.customer_id;

-- View 4: Shipment Delivery Performance (OTD % source)
CREATE VIEW v_delivery_performance AS
SELECT
    s.id,
    s.tracking_number,
    s.project_id,
    p.code AS project_code,
    p.name AS project_name,
    s.customer_id,
    c.name AS customer_name,
    s.carrier,
    s.origin_site,
    s.destination,
    s.status,
    s.qty,
    s.planned_ship_date,
    s.actual_ship_date,
    s.planned_delivery_date,
    s.actual_delivery_date,
    s.notes,
    CASE
        WHEN s.status = 'Delivered' AND s.actual_delivery_date <= s.planned_delivery_date THEN 1
        WHEN s.status = 'Delivered' AND s.actual_delivery_date > s.planned_delivery_date  THEN 0
        ELSE NULL
    END AS on_time_flag,
    CASE
        WHEN s.status = 'Delivered'
            THEN MAX(0, CAST(julianday(s.actual_delivery_date) - julianday(s.planned_delivery_date) AS INTEGER))
        WHEN s.status != 'Delivered' AND s.planned_delivery_date < date('now')
            THEN CAST(julianday(date('now')) - julianday(s.planned_delivery_date) AS INTEGER)
        ELSE 0
    END AS delay_days,
    CASE
        WHEN s.status = 'Delayed'
          OR (s.status != 'Delivered' AND s.planned_delivery_date < date('now'))
            THEN 1
        ELSE 0
    END AS is_delayed
FROM shipments s
JOIN projects p  ON p.id = s.project_id
JOIN customers c ON c.id = s.customer_id;

-- ============================================================================
-- AUDIT LOG TRIGGERS (INSERT / UPDATE on projects, ncr_capa, rma_cases)
-- ============================================================================

CREATE TRIGGER trg_projects_insert
AFTER INSERT ON projects
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'projects',
        NEW.id,
        'INSERT',
        'Created project ' || NEW.code || ' (' || NEW.name || ')',
        NULL,
        json_object(
            'code', NEW.code,
            'name', NEW.name,
            'status', NEW.status,
            'health', NEW.health,
            'site', NEW.site,
            'completion_pct', NEW.completion_pct,
            'yield_pct', NEW.yield_pct
        )
    );
END;

CREATE TRIGGER trg_projects_update
AFTER UPDATE ON projects
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'projects',
        NEW.id,
        'UPDATE',
        'Updated project ' || NEW.code || ': status ' || OLD.status || ' -> ' || NEW.status || ', health ' || OLD.health || ' -> ' || NEW.health,
        json_object(
            'status', OLD.status,
            'health', OLD.health,
            'site', OLD.site,
            'completion_pct', OLD.completion_pct,
            'yield_pct', OLD.yield_pct,
            'actual_cost_usd', OLD.actual_cost_usd
        ),
        json_object(
            'status', NEW.status,
            'health', NEW.health,
            'site', NEW.site,
            'completion_pct', NEW.completion_pct,
            'yield_pct', NEW.yield_pct,
            'actual_cost_usd', NEW.actual_cost_usd
        )
    );
END;

CREATE TRIGGER trg_ncr_capa_insert
AFTER INSERT ON ncr_capa
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'ncr_capa',
        NEW.id,
        'INSERT',
        'Opened NCR ' || NEW.ncr_number || ' [' || NEW.severity || '] - ' || NEW.title,
        NULL,
        json_object(
            'ncr_number', NEW.ncr_number,
            'severity', NEW.severity,
            'status', NEW.status,
            'site', NEW.site,
            'project_id', NEW.project_id
        )
    );
END;

CREATE TRIGGER trg_ncr_capa_update
AFTER UPDATE ON ncr_capa
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'ncr_capa',
        NEW.id,
        'UPDATE',
        'Updated NCR ' || NEW.ncr_number || ': status ' || OLD.status || ' -> ' || NEW.status,
        json_object(
            'status', OLD.status,
            'severity', OLD.severity,
            'root_cause', OLD.root_cause,
            'corrective_action', OLD.corrective_action
        ),
        json_object(
            'status', NEW.status,
            'severity', NEW.severity,
            'root_cause', NEW.root_cause,
            'corrective_action', NEW.corrective_action
        )
    );
END;

CREATE TRIGGER trg_rma_cases_insert
AFTER INSERT ON rma_cases
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'rma_cases',
        NEW.id,
        'INSERT',
        'Created RMA ' || NEW.rma_number || ' for SN ' || NEW.serial_number || ' (' || NEW.reason_code || ')',
        NULL,
        json_object(
            'rma_number', NEW.rma_number,
            'serial_number', NEW.serial_number,
            'reason_code', NEW.reason_code,
            'severity', NEW.severity,
            'status', NEW.status,
            'warranty_flag', NEW.warranty_flag
        )
    );
END;

CREATE TRIGGER trg_rma_cases_update
AFTER UPDATE ON rma_cases
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, summary, old_values, new_values)
    VALUES (
        'rma_cases',
        NEW.id,
        'UPDATE',
        'Updated RMA ' || NEW.rma_number || ': status ' || OLD.status || ' -> ' || NEW.status,
        json_object(
            'status', OLD.status,
            'severity', OLD.severity,
            'resolution', OLD.resolution,
            'warranty_flag', OLD.warranty_flag
        ),
        json_object(
            'status', NEW.status,
            'severity', NEW.severity,
            'resolution', NEW.resolution,
            'warranty_flag', NEW.warranty_flag
        )
    );
END;
