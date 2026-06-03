"""
pipeline/phases/phase1_scraper.py
─────────────────────────────────────────────────────────────
Phase 1 — Web Scraper v2
Wraps le module web-scraperv2 existant (Pipeline2.py + extractors).
Retourne un dict normalisé : company_name, email, phone, address,
country, description, services, technologies, clients...
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

from app.pipeline.normalizer import normalize_raw_dict
from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

# Chemin vers le web scraper existant (monté via Docker volume)
WEB_SCRAPER_DIR = Path(__file__).parent / "web_scraper" / "web-scraperv2"


def _load_module(name: str, path: Path) -> Any:
    """Charge un module Python depuis un chemin absolu."""
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    for p in [WEB_SCRAPER_DIR, WEB_SCRAPER_DIR / "extraction"]:
        s = str(p)
        if s not in sys.path:
            sys.path.insert(0, s)


async def run(
    url:     str,
    tracker: ProvenanceTracker,
) -> dict:
    """
    Exécute le web scraper sur l'URL donnée.
    Retourne le dict web_intelligence normalisé.
    """
    logger.info(f"[Phase 1] Web scraper → {url}")
    _setup_sys_path()

    try:
        pipeline = _load_module("Pipeline2_mod", WEB_SCRAPER_DIR / "Pipeline2.py")
        raw: dict = await pipeline.process_company(url, logger)
    except Exception as exc:
        logger.error(f"[Phase 1] Erreur scraper: {exc}")
        raw = {"website_url": url, "error": str(exc)}

    result = normalize_raw_dict(raw)
    tracker.record_batch(result, source="web_scraper", method="crawl4ai+ollama")
    logger.info(f"[Phase 1] ✅ company_name={result.get('company_name')} country={result.get('country')}")
    return result
