"""Production endpoints: GET /production/work-orders, GET /production/summary."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth import get_current_user, get_customer_scope
from db import fetch_all, fetch_one, queries

router = APIRouter(prefix="/production", tags=["Production"])


@router.get("/work-orders")
def list_work_orders(
    status_filter: str | None = Query(default=None, alias="status"),
    site: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    rows = fetch_all(
        queries.LIST_WORK_ORDERS,
        (scope, scope, status_filter or None, status_filter or None, site or None, site or None),
    )
    return {"items": rows, "total": len(rows)}


@router.get("/summary")
def production_summary(current_user: dict = Depends(get_current_user)) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    summary = fetch_one(queries.PRODUCTION_SUMMARY, (scope, scope)) or {}
    by_site = fetch_all(queries.PRODUCTION_BY_SITE, (scope, scope))
    return {"summary": summary, "by_site": by_site}
