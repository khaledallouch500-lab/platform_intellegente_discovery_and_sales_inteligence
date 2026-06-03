"""
pipeline/phases/phase2_linkedin.py
─────────────────────────────────────────────────────────────
Phase 2 — LinkedIn Scraper
Wraps le scraper Playwright LinkedIn existant.
Retourne : sector, company_size, headquarters, founded, specialties, followers.
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

LINKEDIN_DIR = Path(__file__).parent / "linkedin_scraper"


def _load_module(name: str, path: Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    s = str(LINKEDIN_DIR)
    if s not in sys.path:
        sys.path.insert(0, s)
    # Purge le cache config pour éviter le conflit LinkedIn/autres modules
    for key in list(sys.modules.keys()):
        if key in ("config", "li_config"):
            del sys.modules[key]


async def run(
    company:    dict,
    tracker:    ProvenanceTracker,
    skip:       bool = False,
) -> dict:
    """
    Scrape la page LinkedIn de l'entreprise.
    company doit contenir : company_name, website_url (optionnel : linkedin_url).
    """
    if skip:
        logger.info("[Phase 2] LinkedIn — skip demandé")
        return {}

    name = company.get("company_name", "")
    logger.info(f"[Phase 2] LinkedIn → {name}")
    _setup_sys_path()

    try:
        _load_module("li_config_mod", LINKEDIN_DIR / "config.py")
        _load_module("li_config_mod",  LINKEDIN_DIR / "config.py")
        _load_module("li_utils_mod",   LINKEDIN_DIR / "utils.py")
        _load_module("li_browser_mod", LINKEDIN_DIR / "browser.py")
        scraper_mod  = _load_module("li_scraper_mod",  LINKEDIN_DIR / "scraper.py")
        exporter_mod = _load_module("li_exporter_mod", LINKEDIN_DIR / "exporter.py")

        from playwright.async_api import async_playwright
        import sys as _sys
        _sys.path.insert(0, str(LINKEDIN_DIR))
        from browser import create_browser, apply_stealth, ensure_logged_in

        async with async_playwright() as p:
            browser, context = await create_browser(p)
            page = await context.new_page()
            await apply_stealth(page)
            await ensure_logged_in(page, context)

            slug = await scraper_mod.search_company_slug(page, name)
            if not slug:
                await browser.close()
                raw = {"error": f"LinkedIn slug non trouvé pour {name}"}
            else:
                info     = await scraper_mod.scrape_company_about(page, slug)
                services = await scraper_mod.scrape_company_services(page, slug)
                info["services"] = services
                membres  = await scraper_mod.scrape_company_members(page, slug, max_members=5)
                info["membres"] = membres
                info["linkedin_url"] = f"https://www.linkedin.com/company/{slug}"
                await browser.close()
                raw = info
    except Exception as exc:
        logger.warning(f"[Phase 2] LinkedIn erreur: {exc}")
        return {"error": str(exc)}

    tracker.record_batch(raw, source="linkedin", method="playwright")
    logger.info(f"[Phase 2] ✅ sector={raw.get('secteur')} size={raw.get('taille')}")
    return raw
