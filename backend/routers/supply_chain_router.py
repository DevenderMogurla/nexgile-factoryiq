"""Supply Chain endpoints: GET /supply-chain/shipments, GET /supply-chain/inventory."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth import get_current_user, get_customer_scope, require_roles
from db import fetch_all, queries

router = APIRouter(prefix="/supply-chain", tags=["Supply Chain"])


@router.get("/shipments")
def list_shipments(
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    rows = fetch_all(
        queries.LIST_SHIPMENTS,
        (scope, scope, status_filter or None, status_filter or None),
    )
    delayed_count = sum(1 for r in rows if r["is_delayed"] == 1)
    in_transit_count = sum(1 for r in rows if r["status"] in ("In Transit", "Customs"))
    return {
        "items": rows,
        "total": len(rows),
        "delayed_count": delayed_count,
        "in_transit_count": in_transit_count,
    }


@router.get("/inventory")
def list_inventory(
    site: str | None = Query(default=None),
    low_stock_only: bool = Query(default=False),
    current_user: dict = Depends(require_roles("admin", "planner", "quality", "service")),
) -> dict[str, Any]:
    rows = fetch_all(
        queries.LIST_INVENTORY,
        (site or None, site or None, 1 if low_stock_only else 0),
    )
    low_count = sum(1 for r in rows if r["is_low_stock"] == 1)
    critical_count = sum(1 for r in rows if r["stock_status"] == "Critical")
    return {
        "items": rows,
        "total": len(rows),
        "low_stock_count": low_count,
        "critical_count": critical_count,
    }
