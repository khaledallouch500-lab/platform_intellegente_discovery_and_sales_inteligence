"""
app/api/routers/auth.py
POST /auth/login  → JWT token + user object (aligné frontend)
GET  /auth/me     → infos utilisateur courant
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.core.config import settings
from app.api.core.dependencies import get_current_user, require_admin
from app.api.core.security import create_access_token, hash_password, verify_password
from app.api.models.auth import Token, UserCreate, UserLogin, UserContext, UserOut, Role

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Auth"])

# ── User store (remplace par PostgreSQL quand prêt) ──────────
_USERS: dict = {
    "admin@b2b.io": {
        "user_id":       "usr_001",
        "name":          "Admin B2B",
        "password_hash": hash_password("admin1234"),
        "role":          Role.ADMIN,
    },
    "manager@b2b.io": {
        "user_id":       "usr_002",
        "name":          "Manager B2B",
        "password_hash": hash_password("manager1234"),
        "role":          Role.MANAGER,
    },
    "commercial@b2b.io": {
        "user_id":       "usr_003",
        "name":          "Commercial B2B",
        "password_hash": hash_password("commercial1234"),
        "role":          Role.COMMERCIAL,
    },
    "sales@b2b.io": {
        "user_id":       "usr_004",
        "name":          "Sales B2B",
        "password_hash": hash_password("sales1234"),
        "role":          Role.VIEWER,
    },
}


@router.post("/login", response_model=Token)
def login(body: UserLogin):
    user = _USERS.get(body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )
    token = create_access_token({
        "sub":   user["user_id"],
        "email": body.email,
        "role":  user["role"].value,
    })
    logger.info(f"[Auth] Login OK → {body.email} ({user['role']})")

    return Token(
        access_token=token,
        expires_in=settings.JWT_EXPIRE_MINUTES * 60,
        user=UserOut(
            user_id=user["user_id"],
            name=user["name"],
            email=body.email,
            role=user["role"],
        ),
    )


@router.get("/me", response_model=UserOut)
def me(user: UserContext = Depends(get_current_user)):
    u = _USERS.get(user.email, {})
    return UserOut(
        user_id=user.user_id,
        email=user.email,
        name=u.get("name", user.email),
        role=user.role,
    )


@router.post("/users", response_model=UserOut, dependencies=[Depends(require_admin)])
def create_user(body: UserCreate):
    if body.email in _USERS:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    uid = f"usr_{len(_USERS) + 1:03}"
    _USERS[body.email] = {
        "user_id":       uid,
        "name":          body.email.split("@")[0],
        "password_hash": hash_password(body.password),
        "role":          body.role,
    }
    logger.info(f"[Auth] Nouvel utilisateur → {body.email} ({body.role})")
    return UserOut(user_id=uid, email=body.email, name=body.email.split("@")[0], role=body.role)

