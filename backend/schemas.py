"""Pydantic schemas strictly for request/response validation (NO ORM models)."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

Role = Literal["admin", "customer", "planner", "quality", "service"]
ProjectStatus = Literal["Planning", "Active", "On Hold", "Completed", "Cancelled"]
HealthStatus = Literal["Green", "Amber", "Red"]
Severity = Literal["Low", "Medium", "High", "Critical"]
NcrStatus = Literal["Open", "Containment", "Root Cause Analysis", "CAPA Implemented", "Closed"]
RmaReason = Literal["DOA", "DEFECT", "DAMAGE_IN_TRANSIT", "CALIBRATION", "WEAR", "SOFTWARE", "OTHER"]
RmaStatus = Literal["Requested", "Approved", "Received", "In Repair", "Replaced", "Closed", "Rejected"]


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=120)


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: Role
    customer_id: int | None = None
    customer_name: str | None = None
    customer_code: str | None = None
    site: str | None = None
    is_active: int
    created_at: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ProjectCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=30)
    program_id: int
    name: str = Field(..., min_length=3, max_length=140)
    description: str | None = Field(default=None, max_length=1000)
    site: str = Field(..., min_length=2, max_length=60)
    status: ProjectStatus = "Planning"
    health: HealthStatus = "Green"
    owner_name: str = Field(..., min_length=2, max_length=100)
    budget_usd: float = Field(default=0, ge=0)
    actual_cost_usd: float = Field(default=0, ge=0)
    planned_start: str
    planned_end: str
    actual_start: str | None = None
    actual_end: str | None = None
    completion_pct: float = Field(default=0, ge=0, le=100)
    yield_pct: float = Field(default=100, ge=0, le=100)


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=140)
    description: str | None = Field(default=None, max_length=1000)
    site: str | None = Field(default=None, min_length=2, max_length=60)
    status: ProjectStatus | None = None
    health: HealthStatus | None = None
    owner_name: str | None = Field(default=None, min_length=2, max_length=100)
    budget_usd: float | None = Field(default=None, ge=0)
    actual_cost_usd: float | None = Field(default=None, ge=0)
    planned_start: str | None = None
    planned_end: str | None = None
    actual_start: str | None = None
    actual_end: str | None = None
    completion_pct: float | None = Field(default=None, ge=0, le=100)
    yield_pct: float | None = Field(default=None, ge=0, le=100)


class CommentCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=2000)


class NcrCreate(BaseModel):
    project_id: int
    work_order_id: int | None = None
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(..., min_length=5, max_length=2000)
    severity: Severity = "Medium"
    status: NcrStatus = "Open"
    root_cause: str | None = Field(default=None, max_length=1000)
    containment_action: str | None = Field(default=None, max_length=1000)
    corrective_action: str | None = Field(default=None, max_length=1000)
    owner_name: str = Field(..., min_length=2, max_length=100)
    due_date: str


class NcrUpdate(BaseModel):
    severity: Severity | None = None
    status: NcrStatus | None = None
    root_cause: str | None = Field(default=None, max_length=1000)
    containment_action: str | None = Field(default=None, max_length=1000)
    corrective_action: str | None = Field(default=None, max_length=1000)


class RmaCreate(BaseModel):
    project_id: int
    serial_number: str = Field(..., min_length=2, max_length=60)
    part_number: str = Field(..., min_length=2, max_length=60)
    product_name: str = Field(..., min_length=2, max_length=140)
    reason_code: RmaReason
    severity: Severity = "Medium"
    warranty_flag: bool = True
    qty: int = Field(default=1, ge=1, le=10000)
    description: str = Field(..., min_length=5, max_length=2000)


class RmaUpdate(BaseModel):
    status: RmaStatus | None = None
    severity: Severity | None = None
    resolution: str | None = Field(default=None, max_length=2000)
