from __future__ import annotations

import importlib.util
import logging
import re
import sys
import trafilatura
from bs4 import BeautifulSoup
from pathlib import Path
from typing import Any

from app.pipeline.quality.provenance import ProvenanceTracker

logger = logging.getLogger(__name__)

NEWS_DIR = Path(__file__).parent / "articles_scraper"


def _load_module(name: str, path: Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def _setup_sys_path() -> None:
    s = str(NEWS_DIR)
    if s not in sys.path:
        sys.path.insert(0, s)
    # Purge modules en conflit avec autres scrapers
    for key in list(sys.modules.keys()):
        if key in ("config", "utils", "fetcher", "extractor", "discovery"):
            del sys.modules[key]


def _domain_from_url(url: str) -> str:
    if not url:
        return ""
    return re.sub(r"https?://(?:www\.)?", "", url).rstrip("/").split("/")[0]


async def _fetch_dynamic(url: str) -> str:
    """Fetch via Playwright Async — compatible asyncio."""
    import random
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-blink-features=AutomationControlled"],
        )
        context = await browser.new_context(
            viewport={"width": 1920, "height": 1080},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
            locale="fr-FR",
        )
        await context.add_init_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")
        page = await context.new_page()
        try:
            await page.goto(url, wait_until="domcontentloaded", timeout=60000)
            await page.wait_for_timeout(6000)
            html = await page.content()
        finally:
            await browser.close()
    return html


async def _extract_article(url: str) -> dict:
    """Extrait titre + texte via Playwright + trafilatura."""
    try:
        html = await _fetch_dynamic(url)
    except Exception as e:
        logger.warning(f"[Phase 5] fetch_dynamic failed {url}: {e}")
        return {}

    texte = trafilatura.extract(html) or ""
    soup  = BeautifulSoup(html, "html.parser")

    # Titre
    titre = ""
    og = soup.find("meta", property="og:title")
    if og:
        titre = og.get("content", "").strip()
    if not titre and soup.title:
        titre = soup.title.get_text(strip=True)

    # Date
    date = ""
    for attr, val in [("property", "article:published_time"), ("name", "pubdate"), ("name", "date")]:
        tag = soup.find("meta", {attr: val})
        if tag:
            date = tag.get("content", "")
            break

    # Auteur
    auteur = ""
    a_tag = soup.find("meta", {"name": "author"})
    if a_tag:
        auteur = a_tag.get("content", "")

    return {
        "titre":            titre,
        "texte_complet":    texte,
        "extrait":          texte[:300] if texte else "",
        "date_publication": date,
        "auteur":           auteur,
        "langue":           "fr",
        "mots_cles":        [],
    }


async def run(
    company:      dict,
    tracker:      ProvenanceTracker,
    max_articles: int = 15,
) -> dict:
    name    = company.get("company_name", "")
    website = company.get("website_url", "")
    logger.info(f"[Phase 5] Articles -> {name}")
    _setup_sys_path()

    gnews_arts: list[dict] = []
    blog_arts:  list[dict] = []

    try:
        gnews_mod     = _load_module("gnews_articles_mod",     NEWS_DIR / "gnews.py")
        discovery_mod = _load_module("discovery_articles_mod", NEWS_DIR / "discovery.py")
        fetcher_mod   = _load_module("fetcher_articles_mod",   NEWS_DIR / "fetcher.py")
        extractor_mod = _load_module("extractor_articles_mod", NEWS_DIR / "extractor.py")
        sys.modules["fetcher"]   = fetcher_mod
        sys.modules["extractor"] = extractor_mod

        company_info = {
            "company_name": name,
            "domain":       _domain_from_url(website),
            "website_url":  website,
            "aliases":      [],
        }

        # GNews
        gnews_raw = gnews_mod.search_company_articles_gnews(
            company_info=company_info,
            max_results=max_articles,
        )
        gnews_arts = [
            {
                "titre":            a.get("titre_rss", ""),
                "url":              a.get("url", ""),
                "source":           a.get("source_rss", ""),
                "date_publication": a.get("date_rss", ""),
                "extrait":          a.get("resume_rss", ""),
                "texte_complet":    "",
                "auteur":           "",
                "langue":           "",
                "mots_cles":        [],
            }
            for a in (gnews_raw or [])
        ]

        # Blog interne
        if website:
            remaining     = max_articles - len(gnews_arts)
            about_url     = website.replace("www.", "about.")
            internal_urls = discovery_mod.discover_all_article_urls(about_url, company_info)

            for iurl in internal_urls[:remaining]:
                try:
                    # is_article check avec HTML statique (rapide)
                    html_static = fetcher_mod.fetch_page(iurl)
                    if not html_static:
                        continue
                    if not extractor_mod.is_article_page(html_static, iurl):
                        continue

                    # Extraction contenu avec Playwright
                    scraped = await _extract_article(iurl)
                    titre   = scraped.get("titre", "")
                    texte   = scraped.get("texte_complet", "")

                    logger.debug(f"[Phase 5] {iurl[:60]} titre={titre[:30]} texte={len(texte)}")

                    if titre or texte:
                        blog_arts.append({
                            "titre":            titre,
                            "url":              iurl,
                            "source":           company_info["domain"],
                            "date_publication": scraped.get("date_publication", ""),
                            "extrait":          scraped.get("extrait", ""),
                            "texte_complet":    texte,
                            "auteur":           scraped.get("auteur", ""),
                            "langue":           scraped.get("langue", "fr"),
                            "mots_cles":        scraped.get("mots_cles", []),
                        })
                except Exception as e:
                    logger.warning(f"[Phase 5] skip {iurl}: {e}")
                    continue

    except Exception as exc:
        logger.error(f"[Phase 5] erreur: {exc}")
        return {"total": 0, "articles": [], "error": str(exc)}

    arts = gnews_arts + blog_arts
    raw  = {"total": len(arts), "articles": arts[:max_articles]}

    tracker.record_batch(
        {"articles": arts},
        source="gnews+blog",
        method="scraping",
        confidence=0.75,
    )
    logger.info(f"[Phase 5] OK {len(arts)} articles (gnews={len(gnews_arts)}, blog={len(blog_arts)})")
    return raw
