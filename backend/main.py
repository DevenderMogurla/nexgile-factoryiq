"""Nexgile FactoryIQ Manufacturing Excellence Portal - FastAPI Entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db import init_db
from routers import (
    after_sales_router,
    auth_router,
    dashboard_router,
    notifications_router,
    production_router,
    projects_router,
    quality_router,
    search_router,
    supply_chain_router,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    notifications_router.sync_notifications()
    yield


app = FastAPI(
    title="Nexgile FactoryIQ API",
    description=(
        "Manufacturing Excellence Portal MVP backed by pure parameterized SQLite SQL "
        "(no ORM), analytical VIEWs, and audit_log TRIGGERs."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(dashboard_router.router)
app.include_router(projects_router.router)
app.include_router(production_router.router)
app.include_router(supply_chain_router.router)
app.include_router(quality_router.router)
app.include_router(after_sales_router.router)
app.include_router(search_router.router)
app.include_router(notifications_router.router)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "Nexgile FactoryIQ API"}
