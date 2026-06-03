"""
pipeline/orchestrator.py
─────────────────────────────────────────────────────────────
Chef d'orchestre du pipeline B2B.
Point d'entrée unique appelé par Celery tasks.py.

Flux :
  URL → Phase1 (web) → Phase2 (linkedin) → Phase3 (finance)
      → Phase4 (reviews) → Phase5 (articles) → CompanyBundle

Chaque phase :
  - est exécutée dans try/except (une phase qui plante n'arrête pas le pipeline)
  - met à jour le statut via le callback on_progress
  - enregistre sa provenance dans le ProvenanceTracker
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

from app.pipeline.normalizer import normalize_raw_dict
from app.pipeline.quality.provenance import ProvenanceTracker
from app.pipeline.phases import (
    phase1_scraper,
    phase2_linkedin,
    phase3_finance,
    phase4_reviews,
    phase5_articles,
    phase6_ecommerce,
)
from app.schemas.llm_extraction import (
    EcommerceData,
    ArticlesData,
    ArticleItem,
    CompanyBundle,
    FinanceData,
    FinancialYear,
    LinkedInData,
    ExecutiveInfo,
    EmployeesInfo,
    ReviewsData,
    ReviewComment,
    ReviewScore,
)

logger = logging.getLogger(__name__)

# Type du callback de progression
ProgressCallback = Callable[[int, str, str], Awaitable[None]]
# on_progress(phase_num, status, message)


# ─────────────────────────────────────────────────────────────
# HELPERS DE MAPPING dict → Pydantic
# ─────────────────────────────────────────────────────────────

def _map_finance(raw: dict) -> FinanceData | None:
    if not raw or raw.get("error"):
        return None
    executives = [
        ExecutiveInfo(name=e.get("name", ""), role=e.get("role"))
        for e in (raw.get("executives") or [])
        if e.get("name")
    ]
    emp_raw = raw.get("employees") or {}
    employees = EmployeesInfo(
        min   = raw.get("employees_min"),
        max   = raw.get("employees_max"),
        label = raw.get("employees_label"),
    ) if any([raw.get("employees_min"), raw.get("employees_max"), raw.get("employees_label")]) else None
    return FinanceData(
        source          = raw.get("source"),
        siren           = raw.get("siren"),
        siret           = raw.get("siret"),
        vat_number      = raw.get("vat_number"),
        legal_form      = raw.get("legal_form"),
        creation_year   = raw.get("creation_year"),
        capital         = raw.get("capital"),
        naf_code        = raw.get("naf_code"),
        sector          = raw.get("sector"),
        employees       = employees,
        executives      = executives,
        financials      = FinancialYear(
            year    = raw.get("finance_year"),
            revenue = raw.get("revenue"),
            ebitda  = raw.get("ebitda"),
            equity  = raw.get("equity"),
            debt    = raw.get("debt"),
        ) if any([raw.get("revenue"), raw.get("ebitda")]) else None,
        finance_year    = raw.get("finance_year"),
        finance_history = raw.get("finance_history"),
    )


def _map_linkedin(raw: dict) -> LinkedInData | None:
    if not raw or raw.get("error"):
        return None
    return LinkedInData(
        linkedin_url  = raw.get("linkedin_url"),
        description   = raw.get("description"),
        sector        = raw.get("sector"),
        company_size  = raw.get("company_size"),
        headquarters  = raw.get("headquarters"),
        founded       = raw.get("founded"),
        specialties   = raw.get("specialties") or [],
        followers     = raw.get("followers"),
    )


def _map_reviews(raw: dict) -> ReviewsData | None:
    if not raw:
        return None
    score_raw = raw.get("score") or {}
    comments  = [
        ReviewComment(
            author  = r.get("author"),
            rating  = str(r.get("rating", "")),
            date    = r.get("date"),
            comment = r.get("comment"),
        )
        for r in (raw.get("reviews") or [])
    ]
    return ReviewsData(
        platform      = raw.get("platform", "trustpilot"),
        rating        = str(raw.get("rating", "")),
        review_count  = str(raw.get("review_count", "")),
        score         = ReviewScore(**score_raw) if score_raw else None,
        resume_ia     = raw.get("resume_ia") if isinstance(raw.get("resume_ia"), str) else (raw.get("resume_ia") or {}).get("texte_resume") if isinstance(raw.get("resume_ia"), dict) else None,
        reviews       = comments,
        trustpilot_url= raw.get("trustpilot_url"),
        error         = raw.get("error"),
    )


def _map_ecommerce(raw: dict) -> EcommerceData | None:
    if not raw or raw.get("error"):
        return None
    return EcommerceData(
        is_ecommerce          = raw.get("is_ecommerce", False),
        ecommerce_confidence  = raw.get("ecommerce_confidence", 0.0),
        ecommerce_signals     = raw.get("ecommerce_signals", []),
        platform              = raw.get("platform", []),
        cms                   = raw.get("cms", []),
        frontend_framework    = raw.get("frontend_framework", []),
        payment_gateways      = raw.get("payment_gateways", []),
        analytics             = raw.get("analytics", []),
        crm_marketing         = raw.get("crm_marketing", []),
        shipping              = raw.get("shipping", []),
        security              = raw.get("security", []),
        cdn                   = raw.get("cdn", []),
        hosting               = raw.get("hosting", []),
        live_chat             = raw.get("live_chat", []),
        review_platform       = raw.get("review_platform", []),
        technologies_count    = raw.get("technologies_count", 0),
        all_technologies      = raw.get("all_technologies", {}),
        scan_duration_ms      = raw.get("scan_duration_ms", 0),
    )


def _map_articles(raw: dict) -> ArticlesData | None:
    if not raw:
        return None
    items = [
        ArticleItem(
            titre            = a.get("titre"),
            url              = a.get("url"),
            source           = a.get("source"),
            date_publication = a.get("date_publication"),
            langue           = a.get("langue"),
            auteur           = a.get("auteur"),
            extrait          = a.get("extrait"),
            texte_complet    = a.get("texte_complet"),
            mots_cles        = a.get("mots_cles") or [],
        )
        for a in (raw.get("articles") or [])
    ]
    return ArticlesData(
        total    = raw.get("total", len(items)),
        articles = items,
        error    = raw.get("error"),
    )


# ─────────────────────────────────────────────────────────────
# ORCHESTRATEUR PRINCIPAL
# ─────────────────────────────────────────────────────────────

async def run_pipeline(
    url:            str,
    job_id:         str,
    on_progress:    ProgressCallback | None = None,
    skip_linkedin:  bool = False,
    skip_finance:   bool = False,
    max_articles:   int  = 15,
) -> CompanyBundle:
    """
    Exécute le pipeline complet pour une URL.
    Retourne un CompanyBundle Pydantic validé et annoté.

    Args:
        url           : URL de l'entreprise à scraper
        job_id        : ID du job Celery (pour logs et provenance)
        on_progress   : callback async(phase, status, message)
        skip_linkedin : désactive la phase LinkedIn
        skip_finance  : désactive la phase Finance
        max_articles  : nombre max d'articles à récupérer
    """
    tracker   = ProvenanceTracker(job_id=job_id)
    started   = datetime.now(timezone.utc)
    company   : dict[str, Any] = {}

    async def _progress(phase: int, status: str, msg: str = "") -> None:
        logger.info(f"[Job {job_id}] Phase {phase} → {status} {msg}")
        if on_progress:
            await on_progress(phase, status, msg)

    # ── Phase 1 — Web Scraper ─────────────────────────────────
    await _progress(1, "running")
    try:
        web_data = await phase1_scraper.run(url, tracker)
        company.update(web_data)
        company["scraped_url"] = url
        await _progress(1, "done", f"company={company.get('company_name')}")
    except Exception as exc:
        logger.error(f"[Job {job_id}] Phase 1 FAIL: {exc}")
        company["scraped_url"] = url
        company["company_name"] = company.get("company_name", "UNKNOWN")
        await _progress(1, "failed", str(exc))

    # ── Phase 2 — LinkedIn ────────────────────────────────────
    await _progress(2, "running" if not skip_linkedin else "skipped")
    linkedin_raw: dict = {}
    try:
        linkedin_raw = await phase2_linkedin.run(company, tracker, skip=skip_linkedin)
        # Merge champs LinkedIn dans company (sans écraser web_scraper)
        for k, v in linkedin_raw.items():
            if k not in company or not company[k]:
                company[k] = v
        await _progress(2, "done")
    except Exception as exc:
        logger.warning(f"[Job {job_id}] Phase 2 FAIL: {exc}")
        await _progress(2, "failed", str(exc))

    # ── Phase 3 — Finance ─────────────────────────────────────
    await _progress(3, "running" if not skip_finance else "skipped")
    finance_raw: dict = {}
    try:
        finance_raw = await phase3_finance.run(company, tracker, skip=skip_finance)
        await _progress(3, "done")
    except Exception as exc:
        logger.warning(f"[Job {job_id}] Phase 3 FAIL: {exc}")
        await _progress(3, "failed", str(exc))

    # ── Phase 4 — Reviews ─────────────────────────────────────
    await _progress(4, "running")
    reviews_raw: dict = {}
    try:
        reviews_raw = await phase4_reviews.run(company, tracker)
        await _progress(4, "done")
    except Exception as exc:
        logger.warning(f"[Job {job_id}] Phase 4 FAIL: {exc}")
        await _progress(4, "failed", str(exc))

    # ── Phase 5 — Articles ────────────────────────────────────
    await _progress(5, "running")
    articles_raw: dict = {}
    try:
        articles_raw = await phase5_articles.run(company, tracker, max_articles=max_articles)
        await _progress(5, "done")
    except Exception as exc:
        logger.warning(f"[Job {job_id}] Phase 5 FAIL: {exc}")
        await _progress(5, "failed", str(exc))

    # ── Phase 6 — Tech Stack / E-Commerce ──────────────────────────────────
    await _progress(6, "running")
    ecommerce_raw: dict = {}
    try:
        ecommerce_raw = await phase6_ecommerce.run(company, tracker)
        await _progress(6, "done")
    except Exception as exc:
        logger.warning(f"[Job {job_id}] Phase 6 FAIL: {exc}")
        await _progress(6, "failed", str(exc))

    # ── Assemblage final → CompanyBundle ─────────────────────
    duration = (datetime.now(timezone.utc) - started).total_seconds()
    logger.info(f"[Job {job_id}] Pipeline terminé en {duration:.1f}s — {tracker}")

    bundle = CompanyBundle(
        job_id        = job_id,
        scraped_url   = url,
        company_name  = company.get("company_name", "UNKNOWN"),
        website_url   = company.get("website_url"),
        linkedin_url  = company.get("linkedin_url"),
        email         = company.get("email"),
        phone         = company.get("phone"),
        address       = company.get("address"),
        country       = company.get("country"),
        region        = company.get("region"),
        description   = company.get("description"),
        tagline       = company.get("tagline"),
        services      = company.get("services") or [],
        technologies  = company.get("technologies") or [],
        clients       = company.get("clients") or [],
        certifications= company.get("certifications") or [],
        languages     = company.get("languages") or [],
        linkedin      = _map_linkedin(linkedin_raw),
        finance_pappers = _map_finance(finance_raw.get("pappers")) if finance_raw.get("pappers") else None,
        finance_yahoo   = _map_finance(finance_raw.get("yahoo")) if finance_raw.get("yahoo") else None,
        reviews       = _map_reviews(reviews_raw),
        articles      = _map_articles(articles_raw),
        ecommerce     = _map_ecommerce(ecommerce_raw),
        provenance    = tracker.export(),
    )

    return bundle