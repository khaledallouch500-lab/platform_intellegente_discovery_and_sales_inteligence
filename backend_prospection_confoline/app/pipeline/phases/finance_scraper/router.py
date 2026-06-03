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
    """
    France → Pappers en premier.
    Fallback Yahoo si score insuffisant et FALLBACK_YAHOO_IF_PAPPERS_FAILS=True.
    """
    logger.info("[Router] Route → Pappers")
    result = await pappers_fetch(name, address)

    if result and result.get("_confidence", 0) >= MIN_SCORE_PAPPERS:
        logger.info(f"[Pappers] ✅ Match OK — confidence={result['_confidence']:.2f}")
        return _set_result(company, result, "pappers", result["_confidence"])

    logger.warning("[Pappers] Score insuffisant ou aucun résultat")

    if FALLBACK_YAHOO_IF_PAPPERS_FAILS:
        logger.info("[Router] Fallback → Yahoo Finance")
        return await _route_international(
            company, website, name, "france", address,
            yahoo_fetch, source_prefix="pappers_fallback_"
        )

    return _set_result(company, None, "pappers_no_match", None)


async def _route_international(company, website, name, country, address,
                                yahoo_fetch, source_prefix=""):
    """
    International (ou fallback France) → Yahoo Finance.
    """
    logger.info("[Router] Route → Yahoo Finance")
    result = yahoo_fetch(website, name, country, address)

    if result and result.get("_match_score", 0) >= MIN_SCORE_YAHOO:
        logger.info(f"[Yahoo] ✅ Match OK — score={result['_match_score']:.2f}")
        return _set_result(company, result,
                           f"{source_prefix}yahoo",
                           result["_match_score"])

    logger.warning("[Yahoo] Score insuffisant ou aucun résultat")
    return _set_result(company, None, f"{source_prefix}yahoo_no_match", None)


# ══════════════════════════════════════════════════════════════════
# HELPER
# ══════════════════════════════════════════════════════════════════

def _normalize_country(raw: str | None) -> str:
    return (raw or "").strip().lower()


def _set_result(company: dict, data, source: str, confidence) -> dict:
    company["finance_data"]       = data
    company["finance_source"]     = source
    company["finance_confidence"] = confidence
    return company
