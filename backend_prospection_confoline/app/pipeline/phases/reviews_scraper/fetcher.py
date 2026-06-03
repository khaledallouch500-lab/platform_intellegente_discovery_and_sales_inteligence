# fetcher.py — Requêtes HTTP, recherche et sélection d'entreprise

import re
import cloudscraper
import json
import requests
from bs4 import BeautifulSoup
from config import HEADERS

_scraper = cloudscraper.create_scraper(browser={"browser": "chrome", "platform": "windows", "mobile": False})
  

def fetch_page(url: str):
    """Télécharge une page Trustpilot via Playwright Stealth."""
    import time
    try:
        from playwright.sync_api import sync_playwright
        from playwright_stealth import Stealth
    except ImportError as e:
        print(f"  ✗  Playwright non installé: {e}")
        return None
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            Stealth().apply_stealth_sync(page)
            page.goto(url, timeout=30000, wait_until="domcontentloaded")
            time.sleep(2)
            title = page.title()
            if "Verifying" in title or "Just a moment" in title:
                browser.close()
                browser = p.chromium.launch(headless=False)
                page = browser.new_page()
                Stealth().apply_stealth_sync(page)
                page.goto(url, timeout=30000, wait_until="domcontentloaded")
                time.sleep(3)
            html = page.content()
            browser.close()
        from bs4 import BeautifulSoup
        return BeautifulSoup(html, "html.parser")
    except Exception as e:
        print(f"  ✗  Playwright erreur: {e}")
        return None



def _tp_slug_depuis_url(url: str) -> str:
    """Extrait le domaine nu depuis une URL. Ex: https://www.qonto.com -> qonto.com"""
    import re as _re
    url = url.strip().rstrip("/")
    url = _re.sub(r"^https?://", "", url)
    url = _re.sub(r"^(www|app|fr|en|de|es|it|nl)\.", "", url)
    return url.split("/")[0].lower()

def _page_tp_valide(soup) -> bool:
    """Verifie que le soup est bien une page entreprise Trustpilot."""
    if soup is None:
        return False
    title = soup.find("title")
    if not title:
        return False
    t = title.get_text(strip=True).lower()
    return ("avis" in t or "review" in t) and "verifying" not in t

def rechercher_entreprise(nom: str, domaine: str = None) -> list:
    """Cherche la page Trustpilot. Priorite: URL directe > heuristique slug > DuckDuckGo."""
    import re, time

    # 1. Fallback direct depuis le domaine fourni
    if domaine:
        slug = _tp_slug_depuis_url(domaine)
        if slug:
            tp_url = f"https://fr.trustpilot.com/review/{slug}"
            print(f"\n  [1] Test URL directe : {tp_url}")
            try:
                soup = fetch_page(tp_url)
                if _page_tp_valide(soup):
                    print(f"  OK URL directe validee : {tp_url}")
                    return [{"nom": slug.split(".")[0].capitalize(),
                             "slug": slug, "url": tp_url,
                             "nb_avis": "?", "note": "?"}]
                else:
                    print(f"  WARN page invalide pour {tp_url}")
            except Exception as e:
                print(f"  WARN erreur URL directe : {e}")

    # 2. Heuristique slug depuis le nom
    slug_nom = re.sub(r"[^a-z0-9]", "", nom.lower())
    for tld in (".com", ".fr", ".io", ".co"):
        slug = slug_nom + tld
        tp_url = f"https://fr.trustpilot.com/review/{slug}"
        print(f"  [2] Test heuristique : {tp_url}")
        try:
            soup = fetch_page(tp_url)
            if _page_tp_valide(soup):
                print(f"  OK heuristique validee : {tp_url}")
                return [{"nom": slug.split(".")[0].capitalize(),
                         "slug": slug, "url": tp_url,
                         "nb_avis": "?", "note": "?"}]
        except Exception:
            pass

    # 3. DuckDuckGo (dernier recours)
    print(f"\n  [3] DuckDuckGo pour '{nom}'...")
    queries = [f'site:trustpilot.com {nom}']
    if domaine:
        queries.append(f'site:trustpilot.com {_tp_slug_depuis_url(domaine)}')
    for query in queries:
        resultats = _ddg_search(query)
        if resultats:
            return resultats
        time.sleep(1.0)

    print(f"  X  Aucun resultat pour '{nom}'")
    return []


def _ddg_search(query: str) -> list:
    import urllib.parse, re
    HEADERS = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36"
    }
    try:
        resp = requests.get(
            "https://html.duckduckgo.com/html/",
            params={"q": query, "kl": "fr-fr"},
            headers=HEADERS,
            timeout=15,
        )
        resp.raise_for_status()
    except Exception as e:
        return []

    soup = BeautifulSoup(resp.text, "html.parser")
    resultats, seen = [], set()

    for a in soup.find_all("a", href=True):
        href = a["href"]
        if "uddg=" in href:
            href = urllib.parse.unquote(href.split("uddg=")[1].split("&")[0])

        match = re.search(r"trustpilot\.com/review/([a-zA-Z0-9._-]+)", href)
        if not match:
            continue

        slug = match.group(1)
        if slug in seen:
            continue
        seen.add(slug)

        resultats.append({
            "nom":     slug.replace(".", " ").title(),
            "slug":    slug,
            "url":     f"https://fr.trustpilot.com/review/{slug}",
            "nb_avis": "?",
            "note":    "?",
        })

        if len(resultats) >= 3:
            break

    return resultats


def choisir_entreprise(resultats: list):
    """Affiche la liste des résultats avec URL et laisse l'utilisateur choisir."""
    if not resultats:
        print("  ✗  Aucun résultat.")
        return None

    print(f"\n  {'─'*70}")
    print(f"  {'#':<4} {'Entreprise':<28} {'Note':<7} {'Avis':<10} URL")
    print(f"  {'─'*70}")
    for i, r in enumerate(resultats, 1):
        print(f"  {i:<4} {r['nom']:<28} {r['note']:<7} {r['nb_avis']:<10} {r['url']}")
    print(f"  {'─'*70}")

    while True:
        choix = input(f"\n  → Choisir un numéro [1-{len(resultats)}] : ").strip()
        if choix.isdigit() and 1 <= int(choix) <= len(resultats):
            return resultats[int(choix) - 1]
        print(f"  ⚠  Entre un numéro entre 1 et {len(resultats)}")