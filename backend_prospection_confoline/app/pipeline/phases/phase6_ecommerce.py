"""
pipeline/phases/phase6_ecommerce.py
Phase 6 - E-Commerce & Tech Stack Intelligence
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

TECH_DIR = Path(__file__).parent / "ecommerce_detector"


def _load_module(name: str, path: Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    s = str(TECH_DIR)
    if s not in sys.path:
        sys.path.insert(0, s)


async def run(
    company: dict,
    tracker: ProvenanceTracker,
    html:    str = "",
) -> dict:
    name    = company.get("company_name", "")
    website = company.get("website_url", "")
    logger.info(f"[Phase 6] Tech Stack -> {name}")
    _setup_sys_path()

    try:
        tech_mod = _load_module("tech_extractor_mod", TECH_DIR / "tech_extractor.py")

        if not html:
            html_dir = Path(__file__).parent / "web_scraper" / "output" / "html"
            site_name = website.replace("https://","").replace("http://","").rstrip("/").replace("/","").replace(".","_").replace("-","_")
            import os as _os
            html_path = html_dir / (site_name + ".html")
            try:
                if html_path.exists():
                    with open(html_path, "r", encoding="utf-8", errors="ignore") as f:
                        html = f.read()
                    logger.info(f"[Phase 6] HTML from cache: {len(html)} chars")
            except Exception:
                pass

        if not html and website:
            try:
                import requests, urllib3
                urllib3.disable_warnings()
                r = requests.get(
                    website,
                    headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0"},
                    timeout=15,
                    verify=False,
                )
                html = r.text
            except Exception as e:
                logger.warning(f"[Phase 6] fetch failed: {e}")
                return {"error": f"fetch failed: {e}"}

        if not html:
            return {"error": "HTML vide"}

        stack = tech_mod.TechExtractor.analyze(html=html, url=website)
        raw   = stack.to_dict()

        result = {
            "is_ecommerce":         raw.get("is_ecommerce", False),
            "ecommerce_confidence": raw.get("ecommerce_confidence", 0.0),
            "ecommerce_signals":    raw.get("ecommerce_signals", []),
            "platform":             raw.get("platform", []),
            "cms":                  raw.get("cms", []),
            "frontend_framework":   raw.get("frontend_framework", []),
            "payment_gateways":     raw.get("payment_gateways", []),
            "analytics":            raw.get("analytics", []),
            "crm_marketing":        raw.get("crm_marketing", []),
            "shipping":             raw.get("shipping", []),
            "security":             raw.get("security", []),
            "cdn":                  raw.get("cdn", []),
            "hosting":              raw.get("hosting", []),
            "live_chat":            raw.get("live_chat", []),
            "review_platform":      raw.get("review_platform", []),
            "technologies_count":   raw.get("technologies_count", 0),
            "all_technologies":     raw.get("all_technologies", {}),
            "scan_duration_ms":     raw.get("scan_duration_ms", 0),
        }

    except Exception as exc:
        logger.error(f"[Phase 6] Erreur: {exc}")
        return {"error": str(exc)}

    tracker.record_batch(
        result,
        source="tech_extractor",
        method="wappalyzer+html",
        confidence=0.85,
    )
    logger.info(
        f"[Phase 6] OK is_ecommerce={result['is_ecommerce']} "
        f"confidence={result['ecommerce_confidence']}% "
        f"techs={result['technologies_count']}"
    )
    return result
