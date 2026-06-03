"""
app/api/models/auth.py
Modèles Pydantic — Auth, JWT, RBAC
"""
from enum import Enum
from pydantic import BaseModel, EmailStr


class Role(str, Enum):
    VIEWER     = "viewer"
    COMMERCIAL = "commercial"
    MANAGER    = "manager"
    ANALYST    = "analyst"
    ADMIN      = "admin"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    user_id: str
    email: str
    name: str
    role: Role


# ── Token — format aligné avec le frontend ───────────────────
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut          # ← ajouté : frontend attend { access_token, user }


class UserContext(BaseModel):
    """Injecté dans chaque route via Depends."""
    user_id: str
    email: str
    role: Role


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: Role = Role.VIEWER

