"""Notifications & Audit Log endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user, get_customer_scope, require_roles
from db import execute_write, fetch_all, fetch_one, queries

router = APIRouter(tags=["Notifications & Audit"])


def sync_notifications() -> None:
    """Generate/refresh alert notifications in SQL from live operational tables."""
    execute_write(queries.SYNC_DYNAMIC_NOTIFICATIONS)


@router.get("/notifications")
def list_notifications(current_user: dict = Depends(get_current_user)) -> dict[str, Any]:
    sync_notifications()
    scope = get_customer_scope(current_user)
    rows = fetch_all(queries.LIST_NOTIFICATIONS, (scope, scope))
    unread = fetch_one(queries.COUNT_UNREAD_NOTIFICATIONS, (scope, scope)) or {"unread_count": 0}
    return {
        "items": rows,
        "total": len(rows),
        "unread_count": int(unread["unread_count"]),
    }


@router.put("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    scope = get_customer_scope(current_user)
    _, rowcount = execute_write(queries.MARK_NOTIFICATION_READ, (notification_id, scope, scope))
    if rowcount == 0:
        raise HTTPException(status_code=404, detail="Notification not found or access denied")

    unread = fetch_one(queries.COUNT_UNREAD_NOTIFICATIONS, (scope, scope)) or {"unread_count": 0}
    return {"id": notification_id, "is_read": 1, "unread_count": int(unread["unread_count"])}


@router.get("/audit-log")
def list_audit_log(
    current_user: dict = Depends(require_roles("admin", "quality")),
) -> dict[str, Any]:
    rows = fetch_all(queries.LIST_AUDIT_LOG)
    return {"items": rows, "total": len(rows)}
