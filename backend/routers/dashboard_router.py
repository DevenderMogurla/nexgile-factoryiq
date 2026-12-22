"""Executive dashboard endpoint: GET /dashboard/summary."""

from fastapi import APIRouter, Depends

from auth import get_current_user, get_customer_scope
from db import fetch_all, fetch_one, queries

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(current_user: dict = Depends(get_current_user)) -> dict:
    scope = get_customer_scope(current_user)
    # 14 pairs of (? IS NULL OR customer_id = ?) placeholders in DASHBOARD_SUMMARY_KPI
    kpi_params = (scope,) * 28
    kpis = fetch_one(queries.DASHBOARD_SUMMARY_KPI, kpi_params) or {}

    yield_by_site = fetch_all(queries.DASHBOARD_YIELD_BY_SITE, (scope, scope))
    ncr_by_severity = fetch_all(queries.DASHBOARD_NCR_BY_SEVERITY, (scope, scope))
    shipments_by_status = fetch_all(queries.DASHBOARD_SHIPMENTS_BY_STATUS, (scope, scope))

    # Hide global plant low-stock count from external customer logins
    if current_user["role"] == "customer":
        kpis["low_stock_items"] = None

    return {
        "kpis": kpis,
        "charts": {
            "yield_by_site": yield_by_site,
            "ncr_by_severity": ncr_by_severity,
            "shipments_by_status": shipments_by_status,
        },
        "scope": {
            "role": current_user["role"],
            "customer_id": scope,
            "customer_name": current_user.get("customer_name"),
        },
    }
