from typing import Any
"""
app/api/routers/jobs.py
POST /jobs/scrape   → lance le pipeline Celery
GET  /jobs/{job_id} → statut temps réel avec phases
GET  /jobs          → liste des jobs
PATCH /jobs/{id}/cancel → annule un job
"""
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.core.dependencies import get_current_user, require_analyst
from app.api.models.auth import UserContext
from app.api.models.job import (
    JobCreate, JobList, JobResponse, JobStatus,
    CreateJobResponse, PhaseStatus, JobResult, PHASE_NAMES,
)
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/jobs", tags=["Jobs"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _parse_phases(phases_meta: Any) -> list[PhaseStatus]:
    """
    Convertit le meta Celery en liste PhaseStatus.
    Le meta peut être :
      - dict {1: {"status": "done", ...}, 2: ...}  (format tasks.py)
      - list [{phase: 1, status: "done"}, ...]
    """
    if not phases_meta:
        return []

    result = []

    if isinstance(phases_meta, dict):
        for phase_num, info in sorted(phases_meta.items(), key=lambda x: int(x[0])):
            n = int(phase_num)
            result.append(PhaseStatus(
                phase=n,
                name=PHASE_NAMES.get(n, f"Phase {n}"),
                status=info.get("status", "pending"),
                duration_s=info.get("duration_s"),
                error=info.get("message") if info.get("status") == "failed" else None,
            ))
    elif isinstance(phases_meta, list):
        for item in phases_meta:
            n = item.get("phase", 0)
            result.append(PhaseStatus(
                phase=n,
                name=PHASE_NAMES.get(n, item.get("name", f"Phase {n}")),
                status=item.get("status", "pending"),
                duration_s=item.get("duration_s"),
                error=item.get("error"),
            ))

    return result


def _bundle_to_result(info: dict) -> JobResult | None:
    """Convertit le bundle final Celery en JobResult."""
    if not info:
        return None
    completeness_raw = info.get("completeness", 0)
    # completeness peut être 0.78 (float) ou 78 (int)
    if isinstance(completeness_raw, float) and completeness_raw <= 1.0:
        completeness = int(completeness_raw * 100)
    else:
        completeness = int(completeness_raw)

    return JobResult(
        company=info.get("company_name", ""),
        website=info.get("website_url", ""),
        completeness=completeness,
        score=info.get("score"),
        industry=info.get("industry"),
        country=info.get("country"),
        services=info.get("services", []),
        tech_stack=info.get("technologies", []),
        growth_signals=info.get("growth_signals", []),
        contacts=info.get("contacts", []),
    )


# ─── POST /jobs/scrape ────────────────────────────────────────

from typing import Any

@router.post(
    "/scrape",
    response_model=CreateJobResponse,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(require_analyst)],
)
def launch_scrape(
    body: JobCreate,
    user: UserContext = Depends(get_current_user),
):
    """Lance le pipeline complet via Celery. Retourne job_id pour polling."""
    job_id = f"job_{uuid.uuid4().hex[:12]}"

    # Déduit company_name depuis l'URL si absent
    company_name = body.company_name or body.url.replace("https://", "").replace("http://", "").split("/")[0]
    skips = body.get_skips()

    payload = {
        "job_id":       job_id,
        "company_name": company_name,
        "website_url":  body.url,
        "user_id":      user.user_id,
        "skip":         skips,
    }

    celery_app.send_task(
        "app.workers.tasks.run_pipeline",
        kwargs={"payload": payload},
        task_id=job_id,
        queue="scraping",
    )

    logger.info(f"[Jobs] Job lancé → {job_id} | {company_name} | user={user.email}")

    return CreateJobResponse(
        job_id=job_id,
        status=JobStatus.PENDING,
        message=f"Pipeline lancé pour {company_name}",
    )


# ─── GET /jobs/{job_id} ───────────────────────────────────────

@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: str,
    user: UserContext = Depends(get_current_user),
):
    """Statut temps réel via Celery AsyncResult."""
    result = celery_app.AsyncResult(job_id)
    now = _now_iso()

    if result.state == "PENDING":
        return JobResponse(
            id=job_id, job_id=job_id,
            url="", status=JobStatus.PENDING,
            created_at=now,
        )

    if result.state == "FAILURE":
        return JobResponse(
            id=job_id, job_id=job_id,
            url="", status=JobStatus.FAILED,
            created_at=now,
            error=str(result.info),
        )

    if result.state == "SUCCESS":
        info = result.result or {}
        job_result = _bundle_to_result(info)
        return JobResponse(
            id=job_id, job_id=job_id,
            url=info.get("website_url", ""),
            status=JobStatus.DONE,
            created_at=now,
            finished_at=now,
            duration_s=info.get("duration_s"),
            result=job_result,
        )

    # PROGRESS / STARTED
    meta = result.info or {}
    phases = _parse_phases(meta.get("phases", {}))

    return JobResponse(
        id=job_id, job_id=job_id,
        url=meta.get("website_url", ""),
        status=JobStatus.RUNNING,
        created_at=now,
        phases=phases,
    )


# ─── GET /jobs ────────────────────────────────────────────────

@router.get("/", response_model=JobList)
def list_jobs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status_filter: JobStatus | None = Query(None, alias="status"),
    user: UserContext = Depends(get_current_user),
):
    """
    Liste les jobs.
    TODO: brancher PostgreSQL. Pour l'instant retourne liste vide.
    """
    return JobList(total=0, items=[])


# ─── PATCH /jobs/{job_id}/cancel ──────────────────────────────

@router.patch("/{job_id}/cancel", status_code=status.HTTP_200_OK)
def cancel_job(
    job_id: str,
    user: UserContext = Depends(get_current_user),
):
    """Annule un job en cours."""
    celery_app.control.revoke(job_id, terminate=True)
    logger.info(f"[Jobs] Job annulé → {job_id} par {user.email}")
    return {"ok": True, "job_id": job_id}


# ─── DELETE /jobs/{job_id} (admin) ───────────────────────────

@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: str,
    user: UserContext = Depends(get_current_user),
):
    celery_app.control.revoke(job_id, terminate=True)
    logger.info(f"[Jobs] Job supprimé → {job_id}")
