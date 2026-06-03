"""
schemas/job.py
─────────────────────────────────────────────────────────────
Schémas Pydantic pour les jobs de scraping.
JobCreate → soumission API
JobStatus → état en temps réel
JobResult → résultat final
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, HttpUrl


# ─────────────────────────────────────────────────────────────
# ENUMS
# ─────────────────────────────────────────────────────────────

class JobStatusEnum(str, Enum):
    PENDING   = "pending"
    RUNNING   = "running"
    DONE      = "done"
    FAILED    = "failed"
    CANCELLED = "cancelled"


class PhaseEnum(int, Enum):
    WEB_SCRAPER = 1
    LINKEDIN    = 2
    FINANCE     = 3
    REVIEWS     = 4
    ARTICLES    = 5


# ─────────────────────────────────────────────────────────────
# REQUEST / RESPONSE SCHEMAS
# ─────────────────────────────────────────────────────────────

class JobCreate(BaseModel):
    """Corps de la requête POST /jobs/scrape."""
    url:            str   = Field(..., description="URL de l'entreprise à scraper")
    phases:         list[PhaseEnum] = Field(
        default=[1, 2, 3, 4, 5],
        description="Phases à exécuter (toutes par défaut)"
    )
    priority:       int  = Field(default=5, ge=1, le=10, description="Priorité Celery 1→10")
    max_articles:   int  = Field(default=15, ge=1, le=50)
    skip_linkedin:  bool = False
    skip_finance:   bool = False


class PhaseProgress(BaseModel):
    """Progression d'une phase individuelle."""
    phase:      PhaseEnum
    label:      str
    status:     str       # pending | running | done | failed | skipped
    started_at: Optional[datetime] = None
    ended_at:   Optional[datetime] = None
    error:      Optional[str]      = None


class JobStatusResponse(BaseModel):
    """Réponse GET /jobs/{id} — état en temps réel."""
    job_id:         str
    url:            str
    status:         JobStatusEnum
    current_phase:  Optional[int]  = None
    phases:         list[PhaseProgress] = Field(default_factory=list)
    created_at:     datetime
    updated_at:     datetime
    error:          Optional[str]  = None

    model_config = {"from_attributes": True}


class JobResult(BaseModel):
    """Réponse GET /jobs/{id}/result — résultat complet."""
    job_id:         str
    url:            str
    status:         JobStatusEnum
    created_at:     datetime
    completed_at:   Optional[datetime] = None
    duration_s:     Optional[float]    = None
    result:         Optional[dict]     = None   # CompanyBundle sérialisé
    error:          Optional[str]      = None

    model_config = {"from_attributes": True}


class JobListItem(BaseModel):
    """Item dans la liste GET /jobs."""
    job_id:         str
    url:            str
    status:         JobStatusEnum
    company_name:   Optional[str]  = None
    completeness:   Optional[float] = None
    created_at:     datetime

    model_config = {"from_attributes": True}