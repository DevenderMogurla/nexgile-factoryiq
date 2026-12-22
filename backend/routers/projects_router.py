"""Projects, milestones, documents, comments, reference lookups & CSV export."""

import csv
import io
import sqlite3
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse

from auth import get_current_user, get_customer_scope, require_roles
from db import execute_write, fetch_all, fetch_one, queries
from schemas import CommentCreate, ProjectCreate, ProjectUpdate

router = APIRouter(tags=["Projects"])


@router.get("/customers")
def list_customers(current_user: dict = Depends(get_current_user)) -> list[dict[str, Any]]:
    scope = get_customer_scope(current_user)
    return fetch_all(queries.LIST_CUSTOMERS, (scope, scope))


@router.get("/programs")
def list_programs(current_user: dict = Depends(get_current_user)) -> list[dict[str, Any]]:
    scope = get_customer_scope(current_user)
    return fetch_all(queries.LIST_PROGRAMS, (scope, scope))


@router.get("/projects")
def list_projects(
    status_filter: str | None = Query(default=None, alias="status"),
    health: str | None = Query(default=None),
    site: str | None = Query(default=None),
    q: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    like_q = f"%{q.strip()}%" if q and q.strip() else None
    params = (
        scope, scope,
        status_filter or None, status_filter or None,
        health or None, health or None,
        site or None, site or None,
        like_q, like_q, like_q, like_q, like_q, like_q,
    )
    rows = fetch_all(queries.LIST_PROJECTS, params)
    sites = [r["site"] for r in fetch_all(queries.LIST_SITES, (scope, scope))]
    return {"items": rows, "total": len(rows), "sites": sites}


@router.post("/projects", status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: dict = Depends(require_roles("admin", "planner")),
) -> dict[str, Any]:
    program = fetch_one(queries.GET_PROGRAM_BY_ID, (payload.program_id,))
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")

    try:
        new_id, _ = execute_write(
            queries.CREATE_PROJECT,
            (
                payload.code.strip().upper(),
                payload.program_id,
                program["customer_id"],
                payload.name.strip(),
                payload.description,
                payload.site.strip(),
                payload.status,
                payload.health,
                payload.owner_name.strip(),
                payload.budget_usd,
                payload.actual_cost_usd,
                payload.planned_start,
                payload.planned_end,
                payload.actual_start,
                payload.actual_end,
                payload.completion_pct,
                payload.yield_pct,
            ),
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"Project creation failed: {exc}")

    created = fetch_one(queries.GET_PROJECT_BY_ID, (new_id, None, None))
    return created or {"id": new_id}


@router.get("/projects/{project_id}")
def get_project_detail(
    project_id: int,
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    project = fetch_one(queries.GET_PROJECT_BY_ID, (project_id, scope, scope))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    milestones = fetch_all(queries.GET_PROJECT_MILESTONES, (project_id,))
    documents = fetch_all(queries.GET_PROJECT_DOCUMENTS, (project_id, scope, scope))
    comments = fetch_all(queries.GET_PROJECT_COMMENTS, (project_id, scope, scope))
    return {
        "project": project,
        "milestones": milestones,
        "documents": documents,
        "comments": comments,
    }


@router.put("/projects/{project_id}")
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: dict = Depends(require_roles("admin", "planner")),
) -> dict[str, Any]:
    existing = fetch_one(queries.GET_PROJECT_BY_ID, (project_id, None, None))
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        execute_write(
            queries.UPDATE_PROJECT,
            (
                payload.name.strip() if payload.name is not None else None,
                payload.description,
                payload.site.strip() if payload.site is not None else None,
                payload.status,
                payload.health,
                payload.owner_name.strip() if payload.owner_name is not None else None,
                payload.budget_usd,
                payload.actual_cost_usd,
                payload.planned_start,
                payload.planned_end,
                payload.actual_start,
                payload.actual_end,
                payload.completion_pct,
                payload.yield_pct,
                project_id,
            ),
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=400, detail=f"Project update failed: {exc}")

    return fetch_one(queries.GET_PROJECT_BY_ID, (project_id, None, None)) or {}


@router.get("/projects/{project_id}/comments")
def get_project_comments(
    project_id: int,
    current_user: dict = Depends(get_current_user),
) -> list[dict[str, Any]]:
    scope = get_customer_scope(current_user)
    project = fetch_one(queries.GET_PROJECT_BY_ID, (project_id, scope, scope))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return fetch_all(queries.GET_PROJECT_COMMENTS, (project_id, scope, scope))


@router.post("/projects/{project_id}/comments", status_code=status.HTTP_201_CREATED)
def add_project_comment(
    project_id: int,
    payload: CommentCreate,
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    project = fetch_one(queries.GET_PROJECT_BY_ID, (project_id, scope, scope))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    body = payload.body.strip()
    if not body:
        raise HTTPException(status_code=400, detail="Comment body cannot be empty")

    comment_id, _ = execute_write(
        queries.INSERT_COMMENT,
        (project_id, current_user["id"], current_user["full_name"], current_user["role"], body),
    )
    comments = fetch_all(queries.GET_PROJECT_COMMENTS, (project_id, scope, scope))
    for item in comments:
        if item["id"] == comment_id:
            return item
    return {"id": comment_id, "project_id": project_id, "body": body}


@router.get("/export/projects.csv")
def export_projects_csv(current_user: dict = Depends(get_current_user)) -> StreamingResponse:
    scope = get_customer_scope(current_user)
    rows = fetch_all(queries.EXPORT_PROJECTS_CSV, (scope, scope))

    headers = [
        "code", "name", "customer_name", "program_name", "site", "status", "health",
        "computed_health", "owner_name", "budget_usd", "actual_cost_usd",
        "planned_start", "planned_end", "completion_pct", "yield_pct",
        "delayed_milestones", "open_ncrs", "open_rmas", "schedule_variance_days",
    ]
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=headers)
    writer.writeheader()
    for row in rows:
        writer.writerow({h: row.get(h, "") for h in headers})

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="factoryiq_projects.csv"'},
    )
