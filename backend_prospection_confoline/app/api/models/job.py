"""
app/api/models/job.py
Modèles Pydantic — Jobs scraping (alignés avec le frontend React)
"""
from datetime import datetime
from enum import Enum
from typing import Any
from pydantic import BaseModel, HttpUrl


# ── Status — uppercase pour aligner avec le frontend ─────────
class JobStatus(str, Enum):
    PENDING  = "PENDING"
    RUNNING  = "RUNNING"
    DONE     = "DONE"
    FAILED   = "FAILED"
    PARTIAL  = "PARTIAL"


class PhaseStatus(BaseModel):
    phase:      int
    name:       str
    status:     str   # "pending" | "running" | "done" | "failed" | "skipped"
    duration_s: float | None = None
    error:      str   | None = None


# Noms lisibles des phases
PHASE_NAMES = {
    1: "Site scraping",
    2: "LinkedIn",
    3: "Finance (Pappers + Yahoo)",
    4: "Reviews (Trustpilot)",
    5: "Articles",
    6: "Technologies",
}


class JobCreate(BaseModel):
    """Corps de POST /jobs/scrape — frontend envoie { url, options? }"""
    url:            str                    # ← frontend envoie "url"
    company_name:   str | None = None     # optionnel, déduit de l'URL si absent
    skip_linkedin:  bool = False
    skip_finance:   bool = False
    skip_reviews:   bool = False
    skip_articles:  bool = False
    skip_ecommerce: bool = False

    # Support options imbriquées { options: { skip_linkedin: true } }
    options: dict[str, Any] | None = None

    def get_skips(self) -> dict[str, bool]:
        opts = self.options or {}
        return {
            "linkedin":  self.skip_linkedin  or opts.get("skip_linkedin",  False),
            "finance":   self.skip_finance   or opts.get("skip_finance",   False),
            "reviews":   self.skip_reviews   or opts.get("skip_reviews",   False),
            "articles":  self.skip_articles  or opts.get("skip_articles",  False),
            "ecommerce": self.skip_ecommerce or opts.get("skip_ecommerce", False),
        }


class JobResult(BaseModel):
    """Résultat final du pipeline — aligné avec frontend types/Job.ts"""
    company:        str
    website:        str
    completeness:   int          # 0-100
    score:          int   | None = None
    summary:        str   | None = None
    industry:       str   | None = None
    country:        str   | None = None
    size:           str   | None = None
    revenue_range:  str   | None = None
    founded_year:   int   | None = None
    services:       list[str] = []
    tech_stack:     list[str] = []
    growth_signals: list[str] = []
    contacts:       list[dict] = []
    reviews:        list[dict] = []
    finance:        dict  | None = None


class JobResponse(BaseModel):
    """Réponse GET /jobs/{id} — aligné avec frontend types/Job.ts"""
    id:          str                     # ← frontend attend "id" (pas "job_id")
    job_id:      str                     # gardé pour compatibilité
    type:        str = "Discovery"
    url:         str
    status:      JobStatus
    created_at:  str
    started_at:  str | None = None
    finished_at: str | None = None
    duration_s:  float | None = None
    phases:      list[PhaseStatus] = []
    result:      JobResult | None = None
    error:       str | None = None


class CreateJobResponse(BaseModel):
    """Réponse POST /jobs/scrape"""
    job_id:  str
    status:  JobStatus
    message: str


class JobList(BaseModel):
    total: int
    items: list[JobResponse]
