"""
router.py — Routeur finance
===========================
Stratégie :
  1. country == France → Pappers (scraping pappers.fr)
       - confidence >= MIN_SCORE_PAPPERS → retourne données Pappers
       - confidence <  MIN_SCORE_PAPPERS → fallback Yahoo si FALLBACK_YAHOO_IF_PAPPERS_FAILS
  2. country != France → Yahoo Finance directement
       - score >= MIN_SCORE_YAHOO → retourne données Yahoo
       - score <  MIN_SCORE_YAHOO → finance_data = None
  3. country = None → Yahoo si TRY_YAHOO_IF_NO_COUNTRY, sinon None
  4. Pas de nom ni de site → None

Utilisé par le pipeline principal — pas appelé par finance_test.py.
"""

import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from config import (
    MIN_SCORE_PAPPERS,
    MIN_SCORE_YAHOO,
    FALLBACK_YAHOO_IF_PAPPERS_FAILS,
    TRY_YAHOO_IF_NO_COUNTRY,
    FRANCE_VARIANTS,
)

logger = logging.getLogger(__name__)


# ══════════════════════════════════════════════════════════════════
# POINT D'ENTRÉE PRINCIPAL
# ══════════════════════════════════════════════════════════════════

async def enrich(company: dict) -> dict:
    """
    Point d'entrée unique du routeur.
    Reçoit un dict entreprise, retourne le même dict enrichi avec :
      - company["finance_data"]       : dict brut Pappers ou Yahoo, ou None
      - company["finance_source"]     : "pappers" | "yahoo" | "pappers_fallback_yahoo" | ...
      - company["finance_confidence"] : float 0.0–1.0 ou None
    """
    from sources.pappersfr import fetch as pappers_fetch
    from sources.yahoo      import fetch as yahoo_fetch

    country = _normalize_country(company.get("country"))
    name    = company.get("company_name") or ""
    website = company.get("website_url")  or ""
    address = company.get("address")      or ""

    logger.info(f"[Router] country={country!r} | name={name!r} | url={website!r}")

    # Aucune clé de jointure → impossible d'enrichir
    if not name and not website:
        logger.warning("[Router] Aucune clé de jointure — finance ignorée")
        return _set_result(company, None, "no_keys", None)

    # ── Stratégie France : Pappers d'abord ────────────────────────
    if country in FRANCE_VARIANTS:
        return await _route_france(company, name, address, website,
                                   pappers_fetch, yahoo_fetch)

    # ── Stratégie internationale : Yahoo directement ──────────────
    if country or TRY_YAHOO_IF_NO_COUNTRY:
        return await _route_international(company, website, name,
                                          country, address, yahoo_fetch)

    # ── Pas de pays + TRY_YAHOO_IF_NO_COUNTRY=False → rien ────────
    return _set_result(company, None, "no_country", None)


# ══════════════════════════════════════════════════════════════════
# ROUTES
# ══════════════════════════════════════════════════════════════════

async def _route_france(company, name, address, website,
                        pappers_fetch, yahoo_fetch):
    """France -> Pappers + Yahoo Finance (les deux)."""
    logger.info("[Router] Route -> France (Pappers + Yahoo)")

    # Pappers
    pappers_data = None
    result = await pappers_fetch(name, address)
    if result and result.get("_confidence", 0) >= MIN_SCORE_PAPPERS:
        logger.info(f"[Pappers] OK - confidence={result['_confidence']:.2f}")
        pappers_data = result
    else:
        logger.warning("[Pappers] Score insuffisant ou aucun resultat")

    # Yahoo
    yahoo_data = None
    result_y = yahoo_fetch(website, name, "france", address)
    if result_y and result_y.get("_match_score", 0) >= MIN_SCORE_YAHOO:
        logger.info(f"[Yahoo] OK - score={result_y['_match_score']:.2f}")
        yahoo_data = result_y
    else:
        logger.warning("[Yahoo] Score insuffisant ou aucun resultat")

    company["finance_pappers"] = pappers_data
    company["finance_yahoo"]   = yahoo_data
    company["finance_source"]  = "pappers+yahoo"
    return company

async def _route_international(company, website, name, country, address,
                                yahoo_fetch, source_prefix=""):
    """International -> Yahoo Finance uniquement."""
    logger.info("[Router] Route -> Yahoo Finance (international)")

    result = yahoo_fetch(website, name, country, address)
    if result and result.get("_match_score", 0) >= MIN_SCORE_YAHOO:
        logger.info(f"[Yahoo] OK - score={result['_match_score']:.2f}")
        company["finance_pappers"] = None
        company["finance_yahoo"]   = result
        company["finance_source"]  = "yahoo"
    else:
        logger.warning("[Yahoo] Score insuffisant ou aucun resultat")
        company["finance_pappers"] = None
        company["finance_yahoo"]   = None
        company["finance_source"]  = "yahoo_no_match"
    return company

# ══════════════════════════════════════════════════════════════════
# HELPER
# ══════════════════════════════════════════════════════════════════

def _normalize_country(raw: str | None) -> str:
    return (raw or "").strip().lower()


