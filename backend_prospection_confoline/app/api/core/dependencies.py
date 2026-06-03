"""
app/api/core/dependencies.py
Dépendances FastAPI — extraction + validation du JWT
"""
import logging
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.core.security import decode_token
from app.api.models.auth import Role, UserContext

logger = logging.getLogger(__name__)
bearer = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> UserContext:
    token = credentials.credentials
    payload = decode_token(token)

    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalide ou expiré",
            headers={"WWW-Authenticate": "Bearer"},
        )

    role_str = payload.get("role", "viewer")
    try:
        role = Role(role_str)
    except ValueError:
        role = Role.VIEWER

    return UserContext(
        user_id=payload["sub"],
        email=payload.get("email", ""),
        role=role,
    )


def require_admin(user: UserContext = Depends(get_current_user)) -> UserContext:
    if user.role != Role.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin requis")
    return user


def require_analyst(user: UserContext = Depends(get_current_user)) -> UserContext:
    if user.role not in (Role.ANALYST, Role.ADMIN):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Analyst ou Admin requis")
    return user
