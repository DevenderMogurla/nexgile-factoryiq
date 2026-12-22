"""Global Search endpoint using a single parameterized UNION ALL SQL query."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth import get_current_user, get_customer_scope
from db import fetch_all, queries

router = APIRouter(tags=["Search"])


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=1, max_length=100),
    current_user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    term = q.strip()
    if not term:
        return {"query": q, "total": 0, "items": []}

    scope = get_customer_scope(current_user)
    pattern = f"%{term}%"
    # 5 UNION ALL branches, each with (scope, scope, like, like, like, like)
    branch = (scope, scope, pattern, pattern, pattern, pattern)
    params = branch * 5
    rows = fetch_all(queries.GLOBAL_SEARCH, params)
    return {"query": term, "total": len(rows), "items": rows}
