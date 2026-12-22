"""Quality & Compliance endpoints: NCR/CAPA and Certifications."""

import sqlite3
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth import get_current_user, get_customer_scope, require_roles
from db import execute_write, fetch_all, fetch_one, queries
from schemas import NcrCreate, NcrUpdate

router = APIRouter(prefix="/quality", tags=["Quality & Compliance"])


@router.get("/ncr-capa")
def list_ncr_capa(
    status_filter: str | None = Query(default=None, alias="status"),
    severity: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    rows = fetch_all(
        queries.LIST_NCR_CAPA,
        (scope, scope, status_filter or None, status_filter or None, severity or None, severity or None),
    )
    open_count = sum(1 for r in rows if r["status"] != "Closed")
    return {"items": rows, "total": len(rows), "open_count": open_count}


@router.post("/ncr-capa", status_code=status.HTTP_201_CREATED)
def create_ncr_capa(
    payload: NcrCreate,
    current_user: dict = Depends(require_roles("admin", "quality")),
) -> dict[str, Any]:
    project = fetch_one(queries.GET_PROJECT_CORE, (payload.project_id,))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    next_row = fetch_one(queries.NEXT_NCR_ID)
    next_num = int(next_row["next_id"]) if next_row else 1
    ncr_number = f"NCR-26-{next_num + 100:03d}"

    try:
        new_id, _ = execute_write(
            queries.CREATE_NCR_CAPA,
            (
                ncr_number,
                project["id"],
                project["customer_id"],
                payload.work_order_id,
                payload.title.strip(),
                payload.description.strip(),
                project["site"],
                payload.severity,
                payload.status,
                payload.root_cause,
                payload.containment_action,
                payload.corrective_action,
                payload.owner_name.strip(),
                payload.due_date,
            ),
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"NCR creation failed: {exc}")

    return fetch_one(queries.GET_NCR_BY_ID, (new_id,)) or {"id": new_id, "ncr_number": ncr_number}


@router.put("/ncr-capa/{ncr_id}")
def update_ncr_capa(
    ncr_id: int,
    payload: NcrUpdate,
    current_user: dict = Depends(require_roles("admin", "quality")),
) -> dict[str, Any]:
    existing = fetch_one(queries.GET_NCR_BY_ID, (ncr_id,))
    if not existing:
        raise HTTPException(status_code=404, detail="NCR/CAPA record not found")

    execute_write(
        queries.UPDATE_NCR_CAPA,
        (
            payload.severity,
            payload.status,
            payload.root_cause,
            payload.containment_action,
            payload.corrective_action,
            payload.status,
            payload.status,
            payload.status,
            ncr_id,
        ),
    )
    return fetch_one(queries.GET_NCR_BY_ID, (ncr_id,)) or {}


@router.get("/certifications")
def list_certifications(
    site: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    rows = fetch_all(queries.LIST_CERTIFICATIONS, (scope, scope, site or None, site or None))
    expiring_count = sum(1 for r in rows if r["expiry_bucket"] in ("Expired", "Expiring <=30d"))
    return {"items": rows, "total": len(rows), "expiring_30d_count": expiring_count}
