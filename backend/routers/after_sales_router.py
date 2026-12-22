"""After-Sales RMA endpoints: GET/POST/PUT /after-sales/rma."""

import sqlite3
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth import get_current_user, get_customer_scope, require_roles
from db import execute_write, fetch_all, fetch_one, queries
from schemas import RmaCreate, RmaUpdate

router = APIRouter(prefix="/after-sales", tags=["After-Sales"])


@router.get("/rma")
def list_rma_cases(
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    rows = fetch_all(queries.LIST_RMA_CASES, (scope, scope, status_filter or None, status_filter or None))
    open_count = sum(1 for r in rows if r["status"] not in ("Closed", "Rejected"))
    warranty_count = sum(1 for r in rows if r["warranty_flag"] == 1)
    return {
        "items": rows,
        "total": len(rows),
        "open_count": open_count,
        "warranty_count": warranty_count,
    }


@router.post("/rma", status_code=status.HTTP_201_CREATED)
def create_rma_case(
    payload: RmaCreate,
    current_user: dict = Depends(require_roles("admin", "service", "customer")),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    # Verify project exists and (for customers) strictly belongs to their JWT customer_id
    project = fetch_one(queries.GET_PROJECT_BY_ID, (payload.project_id, scope, scope))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found or access denied")

    owner_customer_id = scope if scope is not None else project["customer_id"]
    next_row = fetch_one(queries.NEXT_RMA_ID)
    next_num = int(next_row["next_id"]) if next_row else 1
    rma_number = f"RMA-26-{next_num + 200:03d}"

    try:
        new_id, _ = execute_write(
            queries.CREATE_RMA_CASE,
            (
                rma_number,
                project["id"],
                owner_customer_id,
                payload.serial_number.strip(),
                payload.part_number.strip(),
                payload.product_name.strip(),
                payload.reason_code,
                payload.severity,
                1 if payload.warranty_flag else 0,
                payload.qty,
                payload.description.strip(),
                project["site"],
            ),
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"RMA creation failed: {exc}")

    return fetch_one(queries.GET_RMA_BY_ID, (new_id, scope, scope)) or {"id": new_id, "rma_number": rma_number}


@router.put("/rma/{rma_id}")
def update_rma_case(
    rma_id: int,
    payload: RmaUpdate,
    current_user: dict = Depends(require_roles("admin", "service")),
) -> dict[str, Any]:
    existing = fetch_one(queries.GET_RMA_BY_ID, (rma_id, None, None))
    if not existing:
        raise HTTPException(status_code=404, detail="RMA case not found")

    execute_write(
        queries.UPDATE_RMA_CASE,
        (
            payload.status,
            payload.severity,
            payload.resolution,
            payload.status,
            payload.status,
            payload.status,
            rma_id,
        ),
    )
    return fetch_one(queries.GET_RMA_BY_ID, (rma_id, None, None)) or {}
