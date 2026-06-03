"""
pipeline/phases/phase4_reviews.py
─────────────────────────────────────────────────────────────
Phase 4 — Reviews / Trustpilot
Retourne : rating, review_count, reviews[], resume_ia, trustpilot_url.
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

AVIS_DIR = Path(__file__).parent / "reviews_scraper"


def _load_module(name: str, path: Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    s = str(AVIS_DIR)
    if s not in sys.path:
        sys.path.insert(0, s)
    for key in list(sys.modules.keys()):
        if key in ("config", "fetcher", "parsers"):
            del sys.modules[key]


async def run(
    company:    dict,
    tracker:    ProvenanceTracker,
) -> dict:
    """Scrape les avis Trustpilot pour l'entreprise."""
    name = company.get("company_name", "")
    logger.info(f"[Phase 4] Reviews → {name}")
    _setup_sys_path()

    try:
        # Charge config avis en tant que module isolé
        config_mod  = _load_module("config_avis_mod",   AVIS_DIR / "config.py")
        sys.modules["config"] = config_mod
        fetcher_mod = _load_module("fetcher_avis_mod",  AVIS_DIR / "fetcher.py")
        parsers_mod = _load_module("parsers_avis_mod",  AVIS_DIR / "parsers.py")
        sys.modules.pop("config", None)

        import asyncio as _aio
        results = await _aio.to_thread(fetcher_mod.rechercher_entreprise, name)
        if not results:
            return {"error": "Entreprise non trouvée sur Trustpilot"}

        best    = results[0]
        html = await _aio.to_thread(fetcher_mod.fetch_page, best["url"])
        score   = parsers_mod.scrape_score(html)
        resume  = parsers_mod.scrape_resume(html)
        commentaires = parsers_mod.scrape_commentaires(html) if hasattr(parsers_mod, "scrape_commentaires") else []

        raw = {
            "platform":       "trustpilot",
            "rating":         score.get("note_globale"),
            "review_count":   score.get("nombre_avis"),
            "score":          score,
            "resume_ia":      resume,
            "reviews":        commentaires,
            "trustpilot_url": best.get("url"),
        }

    except Exception as exc:
        logger.warning(f"[Phase 4] Reviews erreur: {exc}")
        return {"error": str(exc)}

    tracker.record_batch(raw, source="trustpilot", method="scraping")
    logger.info(f"[Phase 4] ✅ rating={raw.get('rating')} reviews={raw.get('review_count')}")
    return raw
