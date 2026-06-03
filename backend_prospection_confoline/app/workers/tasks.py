"""
workers/tasks.py — Tâche Celery principale
Exécute le pipeline et met à jour les phases en temps réel.
DB save est optionnel (warning si indisponible, ne plante pas).
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

from celery import Task
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)

PHASE_NAMES = {
    1: "Site scraping",
    2: "LinkedIn",
    3: "Finance (Pappers + Yahoo)",
    4: "Reviews (Trustpilot)",
    5: "Articles",
    6: "Technologies",
}


class PipelineTask(Task):
    """Base Task — connexions DB lazy (pas d'init au démarrage)."""
    _mongo = None

    @property
    def mongo(self):
        if self._mongo is None:
            try:
                from pymongo import MongoClient
                from app.api.core.config import settings
                client = MongoClient(settings.MONGO_URL, serverSelectionTimeoutMS=3000)
                self._mongo = client[settings.MONGO_DB]
            except Exception as e:
                logger.warning(f"[Celery] MongoDB non disponible: {e}")
                self._mongo = None
        return self._mongo


@celery_app.task(
    bind=True,
    base=PipelineTask,
    name="app.workers.tasks.run_pipeline",
    max_retries=2,
    default_retry_delay=30,
    acks_late=True,
)
def scrape_company_task(self, payload: dict) -> dict:
    """
    Tâche Celery principale — lance le pipeline complet.
    Retourne un dict avec company_name, completeness, duration_s.
    """
    url           = payload.get("website_url", "")
    job_id        = payload.get("job_id", "")
    company_name  = payload.get("company_name", "")
    skip          = payload.get("skip", {})
    skip_linkedin = skip.get("linkedin", False)
    skip_finance  = skip.get("finance", False)
    max_articles  = 15

    from app.pipeline.orchestrator import run_pipeline

    started_at = datetime.now(timezone.utc)
    logger.info(f"[Celery] Job {job_id} démarré → {url}")

    # ── Phase tracking ────────────────────────────────────────
    phase_log: dict[str, dict] = {}

    async def on_progress(phase: int, status: str, message: str = "") -> None:
        phase_log[str(phase)] = {
            "status":  status,
            "message": message,
            "ts":      datetime.now(timezone.utc).isoformat(),
        }
        self.update_state(
            state="PROGRESS",
            meta={
                "job_id":        job_id,
                "company_name":  company_name,
                "website_url":   url,
                "current_phase": phase,
                "phases":        dict(phase_log),
            },
        )

    # ── Exécution pipeline ────────────────────────────────────
    try:
        bundle = asyncio.run(
            run_pipeline(
                url=url,
                job_id=job_id,
                on_progress=on_progress,
                skip_linkedin=skip_linkedin,
                skip_finance=skip_finance,
                max_articles=max_articles,
            )
        )

        duration_s  = (datetime.now(timezone.utc) - started_at).total_seconds()
        result_dict = bundle.model_dump(mode="json")

        # ── Sauvegarde JSON sur disque pour Bronze ETL ──────────────
        import json
        from pathlib import Path

        safe_name   = company_name.replace(' ', '_').replace('/', '_')[:40]
        output_dir  = Path('output') / 'companies' / safe_name
        output_dir.mkdir(parents=True, exist_ok=True)

        _file_map = {
            'web_intelligence.json' : {k: result_dict.get(k) for k in ['company_name','website_url','linkedin_url','logo_url','email','phone','address','country','region','description','services','technologies','clients']},
            'linkedin.json'         : result_dict.get('linkedin'),
            'finance_pappers.json'  : result_dict.get('finance_pappers'),
            'finance_yahoo.json'    : result_dict.get('finance_yahoo'),
            'articles.json'         : result_dict.get('articles'),
            'reviews.json'          : result_dict.get('reviews'),
            'tech_stack.json'       : result_dict.get('ecommerce'),
        }
        for fname, data in _file_map.items():
            if data:
                (output_dir / fname).write_text(
                    json.dumps(data, ensure_ascii=False, indent=2),
                    encoding='utf-8'
                )
        logger.info(f'[Celery] JSON sauvegardés → {output_dir}')

        # ── Sauvegarde MongoDB (optionnelle) ──────────────────
        try:
            if self.mongo is not None:
                self.mongo["companies_raw"].insert_one({
                    "job_id":     job_id,
                    "url":        url,
                    "scraped_at": started_at.isoformat(),
                    "duration_s": duration_s,
                    "result":     result_dict,
                })
                logger.info(f"[Celery] MongoDB ✅ sauvegardé job {job_id}")
        except Exception as mongo_err:
            logger.warning(f"[Celery] MongoDB save failed (non bloquant): {mongo_err}")

        # ── Bronze ETL ────────────────────────────────────────
        company_ref    = None
        pipeline_run_id = job_id

        try:
            from app.etl.bronze import run_bronze_etl
            output_dir  = str(output_dir)
            if output_dir:
                company_ref = run_bronze_etl(output_dir, pipeline_run_id)
                logger.info(f'[Celery] Bronze OK — company_ref={company_ref}')
            else:
                logger.warning('[Celery] Bronze ignoré — output_dir non disponible')
        except Exception as bronze_err:
            logger.warning(f'[Celery] Bronze ETL failed (non bloquant): {bronze_err}')

        # ── Silver ETL ────────────────────────────────────────
        silver_ok = False
        if company_ref:
            try:
                from app.etl.silver import run_silver_etl
                silver_ok = run_silver_etl(company_ref, pipeline_run_id)
                logger.info(f'[Celery] Silver OK — company_ref={company_ref}')
            except Exception as silver_err:
                logger.warning(f'[Celery] Silver ETL failed (non bloquant): {silver_err}')

        logger.info(
            f"[Celery] Job {job_id} ✅ DONE "
            f"company={bundle.company_name} "
            f"completeness={bundle.completeness:.0%} "
            f"duration={duration_s:.1f}s"
        )

        return {
            "status":       "DONE",
            "job_id":       job_id,
            "company_name": bundle.company_name,
            "website_url":  url,
            "completeness": bundle.completeness,
            "duration_s":   duration_s,
            "services":     bundle.services or [],
            "technologies": bundle.technologies or [],
            "country":      bundle.country,
            "description":  bundle.description,
        }

    except Exception as exc:
        logger.error(f"[Celery] Job {job_id} FAILED: {exc}", exc_info=True)
        raise self.retry(exc=exc)
