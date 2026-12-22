"""Authentication endpoints: POST /auth/login, GET /auth/me."""

from fastapi import APIRouter, Depends, HTTPException, status

from auth import create_access_token, get_current_user, verify_password
from db import fetch_one, queries
from schemas import LoginRequest, LoginResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    user = fetch_one(queries.GET_USER_BY_EMAIL, (payload.email.strip(),))
    if not user or not user["is_active"] or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token(user)
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return LoginResponse(access_token=token, user=UserResponse(**safe_user))


@router.get("/me", response_model=UserResponse)
def me(current_user: dict = Depends(get_current_user)) -> UserResponse:
    return UserResponse(**current_user)
