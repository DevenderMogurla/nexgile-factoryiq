"""Centralized, parameterized SQL queries for Nexgile FactoryIQ.

ALL database access in the backend MUST reference queries defined here.
Every query uses `?` placeholders — never string concatenation or f-strings
with user input. Tenant isolation is enforced in SQL via:
    (? IS NULL OR customer_id = ?)
where the parameter comes strictly from the verified JWT payload.
"""

# ---------------------------------------------------------------------------
# AUTH & USERS
# ---------------------------------------------------------------------------

GET_USER_BY_EMAIL = """
SELECT
    u.id,
    u.email,
    u.full_name,
    u.password_hash,
    u.role,
    u.customer_id,
    c.name AS customer_name,
    c.code AS customer_code,
    u.site,
    u.is_active,
    u.created_at
FROM users u
LEFT JOIN customers c ON c.id = u.customer_id
WHERE u.email = ? COLLATE NOCASE
LIMIT 1;
"""

GET_USER_BY_ID = """
SELECT
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.customer_id,
    c.name AS customer_name,
    c.code AS customer_code,
    u.site,
    u.is_active,
    u.created_at
FROM users u
LEFT JOIN customers c ON c.id = u.customer_id
WHERE u.id = ?
LIMIT 1;
"""

# ---------------------------------------------------------------------------
# REFERENCE DATA (Customers & Programs for forms/filters)
# ---------------------------------------------------------------------------

LIST_CUSTOMERS = """
SELECT id, code, name, industry, region, tier, primary_contact, contact_email
FROM customers
WHERE (? IS NULL OR id = ?)
ORDER BY name ASC;
"""

LIST_PROGRAMS = """
SELECT
    pr.id,
    pr.code,
    pr.customer_id,
    c.name AS customer_name,
    pr.name,
    pr.site,
    pr.status,
    pr.start_date,
    pr.target_end_date
FROM programs pr
JOIN customers c ON c.id = pr.customer_id
WHERE (? IS NULL OR pr.customer_id = ?)
ORDER BY pr.name ASC;
"""

GET_PROGRAM_BY_ID = """
SELECT id, customer_id, site, name
FROM programs
WHERE id = ?
LIMIT 1;
"""

LIST_SITES = """
SELECT DISTINCT site
FROM projects
WHERE (? IS NULL OR customer_id = ?)
ORDER BY site ASC;
"""

# ---------------------------------------------------------------------------
# DASHBOARD SUMMARY (Single-query KPIs + chart datasets)
# ---------------------------------------------------------------------------

DASHBOARD_SUMMARY_KPI = """
SELECT
    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?)) AS total_projects,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND health = 'Green') AS health_green,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND health = 'Amber') AS health_amber,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND health = 'Red') AS health_red,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND computed_health = 'Green') AS computed_green,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND computed_health = 'Amber') AS computed_amber,

    (SELECT COUNT(*)
     FROM v_project_health
     WHERE (? IS NULL OR customer_id = ?) AND computed_health = 'Red') AS computed_red,

    (SELECT COALESCE(
        ROUND(100.0 * SUM(on_time_flag) / NULLIF(COUNT(on_time_flag), 0), 1),
        100.0
     )
     FROM v_delivery_performance
     WHERE (? IS NULL OR customer_id = ?)) AS on_time_delivery_pct,

    (SELECT COALESCE(ROUND(AVG(yield_pct), 1), 0.0)
     FROM projects
     WHERE (? IS NULL OR customer_id = ?)) AS avg_yield_pct,

    (SELECT COUNT(*)
     FROM ncr_capa
     WHERE (? IS NULL OR customer_id = ?) AND status != 'Closed') AS open_ncrs,

    (SELECT COUNT(*)
     FROM shipments
     WHERE (? IS NULL OR customer_id = ?) AND status IN ('In Transit', 'Customs')) AS shipments_in_transit,

    (SELECT COUNT(*)
     FROM v_delivery_performance
     WHERE (? IS NULL OR customer_id = ?) AND is_delayed = 1) AS delayed_shipments,

    (SELECT COUNT(*)
     FROM v_cert_expiry
     WHERE (? IS NULL OR customer_id = ? OR customer_id IS NULL)
       AND expiry_bucket IN ('Expired', 'Expiring <=30d')) AS certs_expiring_30d,

    (SELECT COUNT(*)
     FROM rma_cases
     WHERE (? IS NULL OR customer_id = ?)
       AND status NOT IN ('Closed', 'Rejected')) AS open_rmas,

    (SELECT COUNT(*)
     FROM v_low_stock
     WHERE is_low_stock = 1) AS low_stock_items;
"""

DASHBOARD_YIELD_BY_SITE = """
SELECT
    site,
    COUNT(*) AS project_count,
    ROUND(AVG(yield_pct), 1) AS avg_yield_pct,
    ROUND(AVG(completion_pct), 1) AS avg_completion_pct
FROM projects
WHERE (? IS NULL OR customer_id = ?)
GROUP BY site
ORDER BY site ASC;
"""

DASHBOARD_NCR_BY_SEVERITY = """
SELECT
    severity,
    COUNT(*) AS total_count,
    SUM(CASE WHEN status != 'Closed' THEN 1 ELSE 0 END) AS open_count
FROM ncr_capa
WHERE (? IS NULL OR customer_id = ?)
GROUP BY severity
ORDER BY CASE severity
    WHEN 'Critical' THEN 1
    WHEN 'High'     THEN 2
    WHEN 'Medium'   THEN 3
    ELSE 4
END;
"""

DASHBOARD_SHIPMENTS_BY_STATUS = """
SELECT
    status,
    COUNT(*) AS count
FROM shipments
WHERE (? IS NULL OR customer_id = ?)
GROUP BY status
ORDER BY count DESC;
"""

# ---------------------------------------------------------------------------
# PROJECTS & DETAIL
# ---------------------------------------------------------------------------

LIST_PROJECTS = """
SELECT
    id, code, name, description,
    program_id, program_code, program_name,
    customer_id, customer_code, customer_name,
    site, status, health, computed_health,
    owner_name, budget_usd, actual_cost_usd,
    planned_start, planned_end, actual_start, actual_end,
    completion_pct, yield_pct,
    total_milestones, delayed_milestones,
    total_wos, active_wos,
    open_ncrs, critical_ncrs,
    open_rmas, delayed_shipments,
    schedule_variance_days,
    created_at, updated_at
FROM v_project_health
WHERE (? IS NULL OR customer_id = ?)
  AND (? IS NULL OR status = ?)
  AND (? IS NULL OR health = ?)
  AND (? IS NULL OR site = ?)
  AND (
      ? IS NULL
      OR code LIKE ?
      OR name LIKE ?
      OR owner_name LIKE ?
      OR customer_name LIKE ?
      OR site LIKE ?
  )
ORDER BY
    CASE computed_health WHEN 'Red' THEN 1 WHEN 'Amber' THEN 2 ELSE 3 END,
    planned_end ASC;
"""

GET_PROJECT_BY_ID = """
SELECT
    id, code, name, description,
    program_id, program_code, program_name,
    customer_id, customer_code, customer_name,
    site, status, health, computed_health,
    owner_name, budget_usd, actual_cost_usd,
    planned_start, planned_end, actual_start, actual_end,
    completion_pct, yield_pct,
    total_milestones, delayed_milestones,
    total_wos, active_wos,
    open_ncrs, critical_ncrs,
    open_rmas, delayed_shipments,
    schedule_variance_days,
    created_at, updated_at
FROM v_project_health
WHERE id = ?
  AND (? IS NULL OR customer_id = ?)
LIMIT 1;
"""

GET_PROJECT_MILESTONES = """
SELECT
    id, project_id, name, phase, owner_name, status,
    planned_date, actual_date, completion_pct, notes,
    CASE
        WHEN status = 'Delayed'
          OR (status != 'Completed' AND planned_date < date('now'))
            THEN 1
        ELSE 0
    END AS is_overdue
FROM milestones
WHERE project_id = ?
ORDER BY planned_date ASC, id ASC;
"""

GET_PROJECT_DOCUMENTS = """
SELECT
    id, project_id, customer_id, doc_number, title, doc_type,
    version, uploaded_by, file_name, file_size_kb, uploaded_at
FROM documents
WHERE project_id = ?
  AND (? IS NULL OR customer_id = ?)
ORDER BY uploaded_at DESC, id DESC;
"""

GET_PROJECT_COMMENTS = """
SELECT
    c.id, c.project_id, c.user_id, c.author_name, c.author_role, c.body, c.created_at
FROM comments c
JOIN projects p ON p.id = c.project_id
WHERE c.project_id = ?
  AND (? IS NULL OR p.customer_id = ?)
ORDER BY c.created_at DESC, c.id DESC;
"""

INSERT_COMMENT = """
INSERT INTO comments (project_id, user_id, author_name, author_role, body)
VALUES (?, ?, ?, ?, ?);
"""

CREATE_PROJECT = """
INSERT INTO projects (
    code, program_id, customer_id, name, description, site, status, health,
    owner_name, budget_usd, actual_cost_usd,
    planned_start, planned_end, actual_start, actual_end,
    completion_pct, yield_pct
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
"""

UPDATE_PROJECT = """
UPDATE projects
SET
    name            = COALESCE(?, name),
    description     = COALESCE(?, description),
    site            = COALESCE(?, site),
    status          = COALESCE(?, status),
    health          = COALESCE(?, health),
    owner_name      = COALESCE(?, owner_name),
    budget_usd      = COALESCE(?, budget_usd),
    actual_cost_usd = COALESCE(?, actual_cost_usd),
    planned_start   = COALESCE(?, planned_start),
    planned_end     = COALESCE(?, planned_end),
    actual_start    = COALESCE(?, actual_start),
    actual_end      = COALESCE(?, actual_end),
    completion_pct  = COALESCE(?, completion_pct),
    yield_pct       = COALESCE(?, yield_pct),
    updated_at      = datetime('now')
WHERE id = ?;
"""

EXPORT_PROJECTS_CSV = """
SELECT
    code, name, customer_name, program_name, site, status, health,
    computed_health, owner_name, budget_usd, actual_cost_usd,
    planned_start, planned_end, completion_pct, yield_pct,
    delayed_milestones, open_ncrs, open_rmas, schedule_variance_days
FROM v_project_health
WHERE (? IS NULL OR customer_id = ?)
ORDER BY code ASC;
"""

# ---------------------------------------------------------------------------
# PRODUCTION
# ---------------------------------------------------------------------------

LIST_WORK_ORDERS = """
SELECT
    wo.id,
    wo.wo_number,
    wo.project_id,
    p.code AS project_code,
    p.name AS project_name,
    wo.customer_id,
    c.name AS customer_name,
    wo.part_number,
    wo.part_name,
    wo.site,
    wo.production_line,
    wo.status,
    wo.planned_qty,
    wo.completed_qty,
    wo.scrap_qty,
    wo.yield_pct,
    ROUND(100.0 * wo.completed_qty / NULLIF(wo.planned_qty, 0), 1) AS completion_pct,
    wo.planned_start,
    wo.planned_end,
    wo.actual_start,
    wo.actual_end,
    wo.created_at
FROM work_orders wo
JOIN projects p  ON p.id = wo.project_id
JOIN customers c ON c.id = wo.customer_id
WHERE (? IS NULL OR wo.customer_id = ?)
  AND (? IS NULL OR wo.status = ?)
  AND (? IS NULL OR wo.site = ?)
ORDER BY
    CASE wo.status
        WHEN 'On Hold'     THEN 1
        WHEN 'In Progress' THEN 2
        WHEN 'Released'    THEN 3
        WHEN 'Planned'     THEN 4
        ELSE 5
    END,
    wo.planned_end ASC;
"""

PRODUCTION_SUMMARY = """
SELECT
    COUNT(*) AS total_work_orders,
    SUM(CASE WHEN status IN ('Released', 'In Progress') THEN 1 ELSE 0 END) AS active_work_orders,
    SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_work_orders,
    SUM(CASE WHEN status = 'On Hold' THEN 1 ELSE 0 END) AS on_hold_work_orders,
    COALESCE(SUM(planned_qty), 0) AS total_planned_qty,
    COALESCE(SUM(completed_qty), 0) AS total_completed_qty,
    COALESCE(SUM(scrap_qty), 0) AS total_scrap_qty,
    COALESCE(ROUND(AVG(yield_pct), 1), 0.0) AS avg_yield_pct,
    COALESCE(
        ROUND(100.0 * SUM(completed_qty) / NULLIF(SUM(planned_qty), 0), 1),
        0.0
    ) AS overall_completion_pct
FROM work_orders
WHERE (? IS NULL OR customer_id = ?);
"""

PRODUCTION_BY_SITE = """
SELECT
    site,
    COUNT(*) AS wo_count,
    SUM(planned_qty) AS planned_qty,
    SUM(completed_qty) AS completed_qty,
    SUM(scrap_qty) AS scrap_qty,
    ROUND(AVG(yield_pct), 1) AS avg_yield_pct
FROM work_orders
WHERE (? IS NULL OR customer_id = ?)
GROUP BY site
ORDER BY site ASC;
"""

# ---------------------------------------------------------------------------
# SUPPLY CHAIN
# ---------------------------------------------------------------------------

LIST_SHIPMENTS = """
SELECT
    id, tracking_number, project_id, project_code, project_name,
    customer_id, customer_name, carrier, origin_site, destination,
    status, qty, planned_ship_date, actual_ship_date,
    planned_delivery_date, actual_delivery_date,
    on_time_flag, delay_days, is_delayed, notes
FROM v_delivery_performance
WHERE (? IS NULL OR customer_id = ?)
  AND (? IS NULL OR status = ?)
ORDER BY
    is_delayed DESC,
    planned_delivery_date ASC;
"""

LIST_INVENTORY = """
SELECT
    id, sku, part_name, category, site, warehouse_bin, unit,
    on_hand_qty, reorder_point, safety_stock, unit_cost_usd,
    supplier_name, lead_time_days, last_updated,
    is_low_stock, stock_status, shortage_qty, suggested_order_qty,
    inventory_value_usd
FROM v_low_stock
WHERE (? IS NULL OR site = ?)
  AND (? = 0 OR is_low_stock = 1)
ORDER BY
    CASE stock_status WHEN 'Critical' THEN 1 WHEN 'Low' THEN 2 ELSE 3 END,
    shortage_qty DESC,
    sku ASC;
"""

# ---------------------------------------------------------------------------
# QUALITY & COMPLIANCE
# ---------------------------------------------------------------------------

LIST_NCR_CAPA = """
SELECT
    n.id, n.ncr_number, n.project_id, p.code AS project_code, p.name AS project_name,
    n.customer_id, c.name AS customer_name, n.work_order_id, wo.wo_number,
    n.title, n.description, n.site, n.severity, n.status,
    n.root_cause, n.containment_action, n.corrective_action,
    n.owner_name, n.due_date, n.closed_date, n.created_at, n.updated_at
FROM ncr_capa n
JOIN projects p   ON p.id = n.project_id
JOIN customers c  ON c.id = n.customer_id
LEFT JOIN work_orders wo ON wo.id = n.work_order_id
WHERE (? IS NULL OR n.customer_id = ?)
  AND (? IS NULL OR n.status = ?)
  AND (? IS NULL OR n.severity = ?)
ORDER BY
    CASE n.status WHEN 'Closed' THEN 2 ELSE 1 END,
    CASE n.severity WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END,
    n.due_date ASC;
"""

CREATE_NCR_CAPA = """
INSERT INTO ncr_capa (
    ncr_number, project_id, customer_id, work_order_id,
    title, description, site, severity, status,
    root_cause, containment_action, corrective_action,
    owner_name, due_date
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
"""

UPDATE_NCR_CAPA = """
UPDATE ncr_capa
SET
    severity           = COALESCE(?, severity),
    status             = COALESCE(?, status),
    root_cause         = COALESCE(?, root_cause),
    containment_action = COALESCE(?, containment_action),
    corrective_action  = COALESCE(?, corrective_action),
    closed_date        = CASE
                            WHEN ? = 'Closed' THEN COALESCE(closed_date, date('now'))
                            WHEN ? IS NOT NULL AND ? != 'Closed' THEN NULL
                            ELSE closed_date
                         END,
    updated_at         = datetime('now')
WHERE id = ?;
"""

GET_NCR_BY_ID = """
SELECT
    n.id, n.ncr_number, n.project_id, p.code AS project_code, p.name AS project_name,
    n.customer_id, c.name AS customer_name, n.work_order_id, wo.wo_number,
    n.title, n.description, n.site, n.severity, n.status,
    n.root_cause, n.containment_action, n.corrective_action,
    n.owner_name, n.due_date, n.closed_date, n.created_at, n.updated_at
FROM ncr_capa n
JOIN projects p   ON p.id = n.project_id
JOIN customers c  ON c.id = n.customer_id
LEFT JOIN work_orders wo ON wo.id = n.work_order_id
WHERE n.id = ?
LIMIT 1;
"""

LIST_CERTIFICATIONS = """
SELECT
    id, cert_number, name, standard, site, issuing_body,
    customer_id, customer_name, scope, status,
    issue_date, expiry_date, last_audit_date,
    days_to_expiry, expiry_bucket
FROM v_cert_expiry
WHERE (? IS NULL OR customer_id = ? OR customer_id IS NULL)
  AND (? IS NULL OR site = ?)
ORDER BY days_to_expiry ASC;
"""

# ---------------------------------------------------------------------------
# AFTER-SALES (RMA CASES)
# ---------------------------------------------------------------------------

LIST_RMA_CASES = """
SELECT
    r.id, r.rma_number, r.project_id, p.code AS project_code, p.name AS project_name,
    r.customer_id, c.name AS customer_name,
    r.serial_number, r.part_number, r.product_name,
    r.reason_code, r.severity, r.status, r.warranty_flag,
    r.qty, r.description, r.resolution, r.site,
    r.opened_date, r.closed_date, r.updated_at
FROM rma_cases r
JOIN projects p  ON p.id = r.project_id
JOIN customers c ON c.id = r.customer_id
WHERE (? IS NULL OR r.customer_id = ?)
  AND (? IS NULL OR r.status = ?)
ORDER BY
    CASE r.status WHEN 'Closed' THEN 2 WHEN 'Rejected' THEN 2 ELSE 1 END,
    r.opened_date DESC,
    r.id DESC;
"""

GET_RMA_BY_ID = """
SELECT
    r.id, r.rma_number, r.project_id, p.code AS project_code, p.name AS project_name,
    r.customer_id, c.name AS customer_name,
    r.serial_number, r.part_number, r.product_name,
    r.reason_code, r.severity, r.status, r.warranty_flag,
    r.qty, r.description, r.resolution, r.site,
    r.opened_date, r.closed_date, r.updated_at
FROM rma_cases r
JOIN projects p  ON p.id = r.project_id
JOIN customers c ON c.id = r.customer_id
WHERE r.id = ?
  AND (? IS NULL OR r.customer_id = ?)
LIMIT 1;
"""

CREATE_RMA_CASE = """
INSERT INTO rma_cases (
    rma_number, project_id, customer_id,
    serial_number, part_number, product_name,
    reason_code, severity, status, warranty_flag,
    qty, description, site, opened_date
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Requested', ?, ?, ?, ?, date('now'));
"""

UPDATE_RMA_CASE = """
UPDATE rma_cases
SET
    status      = COALESCE(?, status),
    severity    = COALESCE(?, severity),
    resolution  = COALESCE(?, resolution),
    closed_date = CASE
                    WHEN ? IN ('Closed', 'Rejected') THEN COALESCE(closed_date, date('now'))
                    WHEN ? IS NOT NULL AND ? NOT IN ('Closed', 'Rejected') THEN NULL
                    ELSE closed_date
                  END,
    updated_at  = datetime('now')
WHERE id = ?;
"""

# ---------------------------------------------------------------------------
# GLOBAL SEARCH (UNION across projects, documents, shipments, NCRs, RMAs)
# ---------------------------------------------------------------------------

GLOBAL_SEARCH = """
SELECT
    'project' AS entity_type,
    id        AS entity_id,
    code      AS ref_code,
    name      AS title,
    site || ' | ' || status || ' | Health: ' || health AS subtitle,
    '/projects/' || id AS route,
    customer_id
FROM projects
WHERE (? IS NULL OR customer_id = ?)
  AND (code LIKE ? OR name LIKE ? OR site LIKE ? OR owner_name LIKE ?)

UNION ALL

SELECT
    'document' AS entity_type,
    id         AS entity_id,
    doc_number AS ref_code,
    title      AS title,
    doc_type || ' v' || version || ' | ' || file_name AS subtitle,
    '/projects/' || project_id AS route,
    customer_id
FROM documents
WHERE (? IS NULL OR customer_id = ?)
  AND (doc_number LIKE ? OR title LIKE ? OR file_name LIKE ? OR doc_type LIKE ?)

UNION ALL

SELECT
    'shipment'      AS entity_type,
    id              AS entity_id,
    tracking_number AS ref_code,
    carrier || ' -> ' || destination AS title,
    origin_site || ' | ' || status || ' | ETA ' || planned_delivery_date AS subtitle,
    '/supply-chain' AS route,
    customer_id
FROM shipments
WHERE (? IS NULL OR customer_id = ?)
  AND (tracking_number LIKE ? OR carrier LIKE ? OR destination LIKE ? OR origin_site LIKE ?)

UNION ALL

SELECT
    'ncr'      AS entity_type,
    id         AS entity_id,
    ncr_number AS ref_code,
    title      AS title,
    severity || ' | ' || status || ' | ' || site AS subtitle,
    '/quality' AS route,
    customer_id
FROM ncr_capa
WHERE (? IS NULL OR customer_id = ?)
  AND (ncr_number LIKE ? OR title LIKE ? OR COALESCE(root_cause, '') LIKE ? OR site LIKE ?)

UNION ALL

SELECT
    'rma'         AS entity_type,
    id            AS entity_id,
    rma_number    AS ref_code,
    product_name || ' (' || serial_number || ')' AS title,
    reason_code || ' | ' || status || ' | ' || site AS subtitle,
    '/after-sales' AS route,
    customer_id
FROM rma_cases
WHERE (? IS NULL OR customer_id = ?)
  AND (rma_number LIKE ? OR product_name LIKE ? OR serial_number LIKE ? OR part_number LIKE ?)

ORDER BY entity_type ASC, ref_code ASC
LIMIT 40;
"""

# ---------------------------------------------------------------------------
# NOTIFICATIONS (SQL-generated alerts from milestones, certs, shipments)
# ---------------------------------------------------------------------------

SYNC_DYNAMIC_NOTIFICATIONS = """
INSERT OR IGNORE INTO notifications (
    user_id, customer_id, target_role, notif_type, severity,
    title, message, entity_type, entity_id, is_read, dedup_key
)
SELECT
    NULL AS user_id,
    p.customer_id AS customer_id,
    NULL AS target_role,
    'milestone_delay' AS notif_type,
    CASE
        WHEN julianday(date('now')) - julianday(m.planned_date) >= 10 THEN 'critical'
        ELSE 'warning'
    END AS severity,
    'Delayed Milestone: ' || m.name AS title,
    'Project ' || p.code || ' (' || p.name || ') milestone "' || m.name || '" planned for ' || m.planned_date || ' is overdue.' AS message,
    'project' AS entity_type,
    p.id AS entity_id,
    0 AS is_read,
    'milestone_delay:' || m.id AS dedup_key
FROM milestones m
JOIN projects p ON p.id = m.project_id
WHERE m.status = 'Delayed'
   OR (m.status != 'Completed' AND m.planned_date < date('now'))

UNION ALL

SELECT
    NULL AS user_id,
    ce.customer_id AS customer_id,
    'quality' AS target_role,
    'cert_expiry' AS notif_type,
    CASE WHEN ce.days_to_expiry < 0 THEN 'critical' ELSE 'warning' END AS severity,
    CASE
        WHEN ce.days_to_expiry < 0 THEN 'Certification Expired: ' || ce.standard
        ELSE 'Certification Expiring in ' || ce.days_to_expiry || 'd: ' || ce.standard
    END AS title,
    ce.name || ' (' || ce.cert_number || ') at ' || ce.site || ' expiry date: ' || ce.expiry_date || '.' AS message,
    'certification' AS entity_type,
    ce.id AS entity_id,
    0 AS is_read,
    'cert_expiry:' || ce.id || ':' || ce.expiry_bucket AS dedup_key
FROM v_cert_expiry ce
WHERE ce.expiry_bucket IN ('Expired', 'Expiring <=30d')

UNION ALL

SELECT
    NULL AS user_id,
    s.customer_id AS customer_id,
    NULL AS target_role,
    'shipment_delay' AS notif_type,
    CASE WHEN s.delay_days >= 7 THEN 'critical' ELSE 'warning' END AS severity,
    'Delayed Shipment: ' || s.tracking_number AS title,
    s.carrier || ' shipment for ' || s.project_code || ' to ' || s.destination || ' is delayed by ' || s.delay_days || ' day(s).' AS message,
    'shipment' AS entity_type,
    s.id AS entity_id,
    0 AS is_read,
    'shipment_delay:' || s.id AS dedup_key
FROM v_delivery_performance s
WHERE s.is_delayed = 1;
"""

LIST_NOTIFICATIONS = """
SELECT
    id, user_id, customer_id, target_role, notif_type, severity,
    title, message, entity_type, entity_id, is_read, created_at
FROM notifications
WHERE (
    ? IS NULL
    OR customer_id = ?
    OR customer_id IS NULL
)
ORDER BY is_read ASC,
    CASE severity WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 ELSE 3 END,
    created_at DESC,
    id DESC;
"""

MARK_NOTIFICATION_READ = """
UPDATE notifications
SET is_read = 1
WHERE id = ?
  AND (? IS NULL OR customer_id = ? OR customer_id IS NULL);
"""

COUNT_UNREAD_NOTIFICATIONS = """
SELECT COUNT(*) AS unread_count
FROM notifications
WHERE is_read = 0
  AND (? IS NULL OR customer_id = ? OR customer_id IS NULL);
"""

# ---------------------------------------------------------------------------
# AUDIT LOG (Populated by SQLite triggers)
# ---------------------------------------------------------------------------

LIST_AUDIT_LOG = """
SELECT id, table_name, record_id, action, summary, old_values, new_values, changed_at
FROM audit_log
ORDER BY id DESC
LIMIT 50;
"""

# ---------------------------------------------------------------------------
# ID / CODE LOOKUPS
# ---------------------------------------------------------------------------

GET_PROJECT_CORE = """
SELECT id, code, customer_id, site
FROM projects
WHERE id = ?
LIMIT 1;
"""

NEXT_NCR_ID = """
SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM ncr_capa;
"""

NEXT_RMA_ID = """
SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM rma_cases;
"""
