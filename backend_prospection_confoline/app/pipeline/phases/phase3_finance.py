"""
pipeline/phases/phase3_finance.py
─────────────────────────────────────────────────────────────
Phase 3 — Finance Router
  France  → Pappers.fr  (SIREN, CA, dirigeants)
  Autres  → Yahoo Finance (revenue, employees, sector)

Normalise le nom de l'entreprise AVANT l'appel (fix ALL CAPS).
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

from app.pipeline.normalizer import normalize_company_name
from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

FINANCE_DIR = Path(__file__).parent / "finance_scraper"


def _load_module(name: str, path: Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    s = str(FINANCE_DIR)
    if s not in sys.path:
        sys.path.insert(0, s)
    # Purge config cache (conflit LinkedIn / Finance)
    for key in list(sys.modules.keys()):
        if key in ("config", "li_config"):
            del sys.modules[key]


def _is_french(company: dict) -> bool:
    """Détermine si l'entreprise est française (routage Pappers)."""
    country = (company.get("country") or "").lower()
    if "france" in country or "français" in country:
        return True
    address = (company.get("address") or "").lower()
    if any(city in address for city in ("paris", "lyon", "marseille", "toulouse")):
        return True
    url = (company.get("website_url") or "").lower()
    if url.endswith(".fr") or ".fr/" in url:
        return True
    return False


async def run(
    company:    dict,
    tracker:    ProvenanceTracker,
    skip:       bool = False,
) -> dict:
    """
    Enrichit les données financières.
    Router : France → Pappers | autres → Yahoo Finance.
    """
    if skip:
        logger.info("[Phase 3] Finance — skip demandé")
        return {}

    # Normalise le nom AVANT l'appel (fix CAPGEMINI → Capgemini)
    name    = normalize_company_name(company.get("company_name") or "Unknown")
    french  = _is_french(company)
    source  = "pappers" if french else "yahoo_finance"

    logger.info(f"[Phase 3] Finance → {name} | route={source.upper()}")
    _setup_sys_path()

    try:
        fin_mod = _load_module("finance_test_mod", FINANCE_DIR / "finance_test.py")
        raw: dict = await fin_mod.enrich_one(
            name    = name,
            country = company.get("country"),
            url     = company.get("website_url"),
        )
    except Exception as exc:
        logger.error(f"[Phase 3] Finance erreur: {exc}")
        return {"error": str(exc), "source": source}

    raw["source"] = source

    def _flat_pappers(data_p: dict) -> dict:
        identite   = data_p.get("identite",   {}) or {}
        activite   = data_p.get("activite",   {}) or {}
        effectif   = data_p.get("effectif",   {}) or {}
        finances   = data_p.get("finances",   {}) or {}
        dirigeants = data_p.get("dirigeants", []) or []
        derniere   = finances.get("derniere_annee")
        histo      = finances.get("historique", {}) or {}
        fin_year   = histo.get(derniere, {}) if derniere else {}
        executives = [{"name": d.get("nom",""), "role": d.get("titre")} for d in dirigeants]
        return {
            "source"         : "pappers",
            "company_name"   : identite.get("company_name"),
            "siren"          : identite.get("siren"),
            "siret"          : identite.get("siret"),
            "vat_number"     : identite.get("vat_number"),
            "legal_form"     : identite.get("legal_form"),
            "capital"        : identite.get("capital_raw"),
            "naf_code"       : identite.get("naf_code"),
            "sector"         : activite.get("secteur"),
            "creation_year"  : activite.get("creation_year"),
            "employees_min"  : effectif.get("min"),
            "employees_max"  : effectif.get("max"),
            "employees_label": effectif.get("label"),
            "executives"     : executives,
            "revenue"        : (fin_year.get("ca") or {}).get("value"),
            "ebitda"         : (fin_year.get("ebitda") or {}).get("value"),
            "equity"         : (fin_year.get("capitaux_propres") or {}).get("value"),
            "debt"           : (fin_year.get("dettes_financieres") or {}).get("value"),
            "finance_year"   : derniere,
            "finance_history": histo,
        }

    def _flat_yahoo(data_y: dict) -> dict:
        if not data_y:
            return {}
        return {
            "source"         : "yahoo_finance",
            "company_name"   : data_y.get("company_name"),
            "sector"         : data_y.get("sector"),
            "employees_label": str(data_y.get("employees")) if data_y.get("employees") else None,
            "revenue"        : data_y.get("revenue"),
            "executives"     : [],
            "finance_year"   : str(data_y.get("fiscal_year_end", "")),
        }

    if french:
        pappers_flat = _flat_pappers(raw.get("data_pappers") or {})
        yahoo_flat   = _flat_yahoo(raw.get("data_yahoo") or {})
        tracker.record_batch(pappers_flat, source="pappers", method="scraping")
        if yahoo_flat:
            tracker.record_batch(yahoo_flat, source="yahoo_finance", method="api")
        logger.info(f"[Phase 3] OK siren={pappers_flat.get('siren')} revenue={pappers_flat.get('revenue')}")
        return {"pappers": pappers_flat, "yahoo": yahoo_flat}
    else:
        yahoo_flat = _flat_yahoo(raw.get("data_yahoo") or {})
        tracker.record_batch(yahoo_flat, source="yahoo_finance", method="api")
        logger.info(f"[Phase 3] OK revenue={yahoo_flat.get('revenue')}")
        return {"yahoo": yahoo_flat}
