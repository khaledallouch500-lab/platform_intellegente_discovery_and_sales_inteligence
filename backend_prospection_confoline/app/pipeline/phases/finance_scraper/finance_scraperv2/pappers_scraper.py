"""
pappers_scraper.py — Extraction brute Pappers → raw JSON
Rôle unique : scraper et sauvegarder les données BRUTES sans aucun traitement.
Le processor s'occupe du reste.

Architecture : crawl4ai 0.8 pour tout (recherche + pages entreprise)
  - Un seul AsyncWebCrawler instancié pour toute la session
  - Anti-détection natif crawl4ai
  - Retourne UNIQUEMENT le fichier avec le meilleur score de matching
"""
import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"

import re
import json
import asyncio
import random
import sys
from datetime import datetime, timezone
from pathlib import Path
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).parent))
import sys as _sys
from pathlib import Path as _Path
_sys.path.insert(0, str(_Path(__file__).parent))
from config import CRAWL4AI_HEADLESS, CRAWL4AI_DELAY, CRAWL4AI_TIMEOUT, USER_AGENTS

from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, CacheMode

RAW_DIR = Path("raw")
RAW_DIR.mkdir(exist_ok=True)


# ══════════════════════════════════════════════════════════════════
# CONFIG CRAWL4AI
# ══════════════════════════════════════════════════════════════════

def make_browser_config() -> BrowserConfig:
    return BrowserConfig(
        browser_type="chromium",
        headless=CRAWL4AI_HEADLESS,
        viewport_width=1280,
        viewport_height=800,
        user_agent=random.choice(USER_AGENTS),
        headers={
            "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
            "Accept":          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        verbose=False,
    )


def make_run_config() -> CrawlerRunConfig:
    """Config pages entreprise — scroll complet pour déclencher le lazy-loading."""
    js_scroll = """
        await new Promise(resolve => {
            let total = document.body.scrollHeight;
            window.scrollTo(0, total / 3);
            setTimeout(() => {
                window.scrollTo(0, total * 2 / 3);
                setTimeout(() => {
                    window.scrollTo(0, total);
                    setTimeout(resolve, 2000);
                }, 1200);
            }, 1200);
        });
    """
    return CrawlerRunConfig(
        cache_mode=CacheMode.BYPASS,
        page_timeout=CRAWL4AI_TIMEOUT,
        wait_until="domcontentloaded",
        js_code=js_scroll,
        delay_before_return_html=CRAWL4AI_DELAY,
        word_count_threshold=10,
        verbose=False,
    )


def make_search_config() -> CrawlerRunConfig:
    """Config page de recherche — networkidle pour attendre le JS."""
    return CrawlerRunConfig(
        cache_mode=CacheMode.BYPASS,
        page_timeout=45000,
        wait_until="networkidle",
        delay_before_return_html=3.0,
        word_count_threshold=5,
        verbose=False,
    )


# ══════════════════════════════════════════════════════════════════
# FETCHER UNIFIÉ
# ══════════════════════════════════════════════════════════════════

async def fetch_page(crawler: AsyncWebCrawler, url: str,
                     run_config: CrawlerRunConfig) -> dict:
    """Charge une URL via crawl4ai. Retourne {"html": ...}."""
    result = {"html": None}
    try:
        res = await crawler.arun(url=url, config=run_config)
        if res.success and res.html:
            result["html"] = res.html
        else:
            print(f"  ❌ crawl4ai : {res.error_message or 'pas de contenu'}")
    except Exception as e:
        print(f"  ❌ crawl4ai exception : {type(e).__name__}: {e}")
    return result


# ══════════════════════════════════════════════════════════════════
# EXTRACTION BRUTE HTML → dict
# ══════════════════════════════════════════════════════════════════

def extract_raw(html: str, pappers_url: str) -> dict:
    """
    Extrait TOUTES les données disponibles sans nettoyer ni calculer.
    Les valeurs sont stockées telles quelles : chaînes brutes, listes brutes.
    """
    soup      = BeautifulSoup(html, "html.parser")
    full_text = soup.get_text(separator="\n", strip=True)

    raw = {
        "_meta": {
            "source":     "pappers.fr",
            "url":        pappers_url,
            "scraped_at": datetime.now(timezone.utc).isoformat(),
        },
        "identite":            {},
        "dirigeants":          [],
        "finances_raw":        {},
        "html_tables":         [],
        "texte_brut_sections": {},
    }

    # ── 1. Identité ───────────────────────────────────────────────
    h1 = soup.find("h1")
    if h1:
        raw["identite"]["company_name_raw"] = h1.get_text(strip=True)

    main_bloc = soup.find("div", class_="table-container")
    if main_bloc:
        text  = main_bloc.get_text(separator="\n", strip=True)
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        pairs = {}
        for i, line in enumerate(lines):
            nxt = lines[i + 1] if i + 1 < len(lines) else None
            if nxt and line.endswith(":"):
                pairs[line.rstrip(":")] = nxt
        raw["identite"]["main_bloc_pairs"] = pairs

    patterns_id = {
        "siren_raw":      r'(?:SIREN|Siren)[^\d]*(\d[\d\s]{8,10})',
        "siret_raw":      r'(?:SIRET|Siret)[^\d]*(\d[\d\s]{13,16})',
        "vat_raw":        r'(FR\s?\d{2}\s?\d{9})',
        "naf_raw":        r'(\d{4}[A-Z])',
        "capital_raw":    r'Capital social[^\d]*([\d\s\u202f\xa0,\.]+\s*(?:€|EUR)?)',
        "legal_form_raw": r'Forme juridique\s*:?\s*([^\n]{3,80})',
        "creation_raw":   r'(?:Cr[eé]ation|Immatriculat[^\n]{0,20})\s*:?\s*([^\n]{4,30})',
        "effectif_raw":   r'(?:Effectif|Salari[eé]s?)[^\n]*\n([^\n]{1,50})',
        "adresse_raw":    r'(?:Adresse|Si[eè]ge)[^\n]*\n([^\n]{5,120})',
        "activite_raw":   r'(?:Activit[eé]|Secteur)[^\n]*\n([^\n]{5,100})',
    }
    for key, pat in patterns_id.items():
        m = re.search(pat, full_text, re.IGNORECASE)
        if m:
            raw["identite"][key] = m.group(1).strip()

    # ── 2. Dirigeants ─────────────────────────────────────────────
    for d in soup.find_all(class_="dirigeant"):
        parts = [p.strip() for p in d.get_text(separator="|", strip=True).split("|") if p.strip()]
        if parts:
            raw["dirigeants"].append({
                "parts_raw": parts,
                "html_raw":  str(d)[:500],
            })

    # ── 3. Tableaux HTML ──────────────────────────────────────────
    for i, table in enumerate(soup.find_all("table")):
        rows = []
        for row in table.find_all("tr"):
            cells = [c.get_text(strip=True) for c in row.find_all(["th", "td"])]
            if any(cells):
                rows.append(cells)
        if rows:
            raw["html_tables"].append({
                "table_index": i,
                "rows":        rows,
                "row_count":   len(rows),
            })

    # ── 4. Sections financières ───────────────────────────────────
    for label, cls in [
        ("finances_bloc",    "finances-bloc"),
        ("section_finances", "section-finances"),
        ("chiffres_cles",    "chiffres-cles"),
        ("bilans",           "bilans"),
    ]:
        blocs = soup.find_all(class_=re.compile(cls, re.IGNORECASE))
        if blocs:
            raw["texte_brut_sections"][label] = [
                b.get_text(separator="\n", strip=True) for b in blocs
            ]

    for id_sel in ["finances", "financier", "bilans", "chiffres"]:
        el = soup.find(id=re.compile(id_sel, re.IGNORECASE))
        if el:
            raw["texte_brut_sections"][f"id_{id_sel}"] = el.get_text(separator="\n", strip=True)

    # ── 5. Regex finances ─────────────────────────────────────────
    for key, pat in {
        "ca_lines":       r"(?:Chiffre d.affaires|CA\b)[^\n]*\n[^\n]+",
        "resultat_lines": r"(?:R[eé]sultat net|B[eé]n[eé]fice net)[^\n]*\n[^\n]+",
        "ebitda_lines":   r"(?:EBITDA|EBE|Exc[eé]dent brut)[^\n]*\n[^\n]+",
        "capitaux_lines": r"(?:Capitaux propres|Fonds propres)[^\n]*\n[^\n]+",
        "dettes_lines":   r"(?:Dettes financ|Endettement)[^\n]*\n[^\n]+",
        "effectif_hist":  r"(?:Effectif|Salari[eé]s?).*?(\d{4}).*?\n[^\n]+",
    }.items():
        matches = re.findall(pat, full_text, re.IGNORECASE)
        if matches:
            raw["finances_raw"][key] = matches[:10]

    yc = re.findall(r'(20\d{2})[^\n]*\n([^\n]{0,100})', full_text)
    if yc:
        raw["finances_raw"]["year_contexts_raw"] = [
            {"year": y, "context": c} for y, c in yc[:30]
        ]

    raw["full_text_length"]  = len(full_text)
    raw["full_text_preview"] = full_text[:3000]

    return raw


# ══════════════════════════════════════════════════════════════════
# MATCHING
# ══════════════════════════════════════════════════════════════════

def compute_match_score(raw_data: dict, company_name: str, address: str = None) -> dict:
    from difflib import SequenceMatcher

    identite  = raw_data.get("identite", {})
    pairs     = identite.get("main_bloc_pairs", {})

    candidate = (identite.get("company_name_raw") or pairs.get("Raison sociale") or "").lower().strip()
    query     = company_name.lower().strip()

    # Nettoyage : supprimer suffixes juridiques courants pour comparaison
    SUFFIXES = r'\b(sas|sa|sasu|sarl|eurl|sci|gie|se|snc|scp|scop|eirl|groupe|group|holding|invest|services|solutions|technologies|tech|digital|france)\b'
    candidate_clean = re.sub(SUFFIXES, '', candidate).strip()
    query_clean     = re.sub(SUFFIXES, '', query).strip()

    score, detail = 0, []

    # Niveau 1 : correspondance exacte (brute ou nettoyée)
    if candidate == query or candidate_clean == query_clean:
        score = 100
        detail.append("nom exact +100")

    # Niveau 2 : l'un contient l'autre (cas OVH / OVHcloud)
    elif query_clean in candidate_clean or candidate_clean in query_clean:
        score = 65
        detail.append("nom inclus +65")

    # Niveau 3 : similarité fuzzy (Ratcliff/Obershelp)
    else:
        ratio = SequenceMatcher(None, query_clean, candidate_clean).ratio()
        if ratio >= 0.85:
            score = 60
            detail.append(f"fuzzy fort ({ratio:.2f}) +60")
        elif ratio >= 0.70:
            score = 45
            detail.append(f"fuzzy moyen ({ratio:.2f}) +45")
        else:
            # Niveau 4 : mots en commun
            qw = set(query_clean.split())
            cw = set(candidate_clean.split())
            common = qw & cw
            if common:
                pts = int(30 * len(common) / max(len(qw), len(cw), 1))
                score += pts
                detail.append(f"mots communs +{pts}")

    # Bonus adresse (inchangé)
    if address:
        addr_raw = identite.get("adresse_raw", "")
        cp_q = re.findall(r'\b\d{5}\b', address)
        cp_c = re.findall(r'\b\d{5}\b', addr_raw)
        if cp_q and cp_c and cp_q[0] == cp_c[0]:
            score = min(score + 30, 100)
            detail.append(f"code postal exact ({cp_q[0]}) +30")
        else:
            vq = set(re.sub(r'\d', '', address).lower().split()) - {"rue","avenue","boulevard","place","chemin",""}
            vc = set(re.sub(r'\d', '', addr_raw).lower().split()) - {"rue","avenue","boulevard","place","chemin",""}
            if vq & vc:
                score = min(score + 15, 100)
                detail.append("ville commune +15")

    return {
        "score":  min(score, 100),
        "detail": " | ".join(detail) or "aucun match",
        "level":  "✅ Excellent" if score >= 80 else "⚠️ Moyen" if score >= 50 else "❌ Faible",
    }


# ══════════════════════════════════════════════════════════════════
# RECHERCHE + SCRAPE — tout via crawl4ai
# ══════════════════════════════════════════════════════════════════

async def scrape_company(company_name: str, address: str = None, max_results: int = 5) -> Path | None:
    """
    1. Recherche Pappers via crawl4ai (anti-détection natif)
    2. Scrape les pages entreprise via crawl4ai (scroll JS)
    3. Retourne UNIQUEMENT le fichier avec le meilleur score
    Un seul crawler pour toute la session.
    """
    search_url  = f"https://www.pappers.fr/recherche?q={company_name.replace(' ', '+')}"
    browser_cfg = make_browser_config()
    search_cfg  = make_search_config()
    page_cfg    = make_run_config()

    async with AsyncWebCrawler(config=browser_cfg) as crawler:

        # ── Étape 1 : recherche ───────────────────────────────────
        print(f"\n  Recherche : {search_url}")
        search_data = await fetch_page(crawler, search_url, search_cfg)

        if not search_data["html"]:
            print("  ❌ Impossible de charger la page de recherche")
            return None

        soup  = BeautifulSoup(search_data["html"], "html.parser")
        links = []
        for a in soup.find_all("a", href=True):
            href = a["href"]
            if "/entreprise/" in href:
                full = f"https://www.pappers.fr{href}" if href.startswith("/") else href
                full = full.split("?")[0]
                if full not in links:
                    links.append(full)

        if not links:
            print("  ❌ Aucun résultat trouvé")
            return None

        total = min(max_results, len(links))
        print(f"  {len(links)} résultats trouvés")

        # ── Étape 2 : scraper 1 à 1, s'arrêter dès score OK ──────
        MIN_ACCEPTABLE = 50   # score suffisant → arrêt immédiat
        MIN_RETOUR     = 30   # score minimum pour retourner quelque chose

        best_path  = None
        best_score = -1

        for i, url in enumerate(links[:total]):
            print(f"\n  [{i+1}/{total}] {url}")

            page_data = None
            for attempt in range(2):
                page_data = await fetch_page(crawler, url, page_cfg)
                if page_data["html"]:
                    break
                if attempt == 0:
                    print(f"      ⚠️  Retry...")
                    await asyncio.sleep(2)

            if not page_data or not page_data["html"]:
                print(f"      ❌ Ignoré")
                continue

            raw_data = extract_raw(page_data["html"], url)
            match    = compute_match_score(raw_data, company_name, address)
            score    = match["score"]

            raw_data["_meta"]["match_score"]  = score
            raw_data["_meta"]["match_detail"] = match["detail"]
            raw_data["_meta"]["match_level"]  = match["level"]

            slug = re.sub(r'[^\w]', '_', url.split("/entreprise/")[-1])[:50]
            path = RAW_DIR / f"{slug}_raw.json"
            path.write_text(json.dumps(raw_data, indent=2, ensure_ascii=False), encoding="utf-8")

            print(f"      {match['level']} ({score}/100) | {match['detail']}")

            if score > best_score:
                best_score = score
                best_path  = path

            # Arrêt dès qu'on a un match acceptable
            if score >= MIN_ACCEPTABLE:
                print(f"  ✅ Match accepté ({score}/100) — arrêt")
                break

            await asyncio.sleep(random.uniform(1.5, 2.5))

        # ── Résultat final ────────────────────────────────────────
        if best_path and best_score >= MIN_RETOUR:
            print(f"  ✅ Retenu : {best_path.name} ({best_score}/100)")
            return best_path
        else:
            print(f"  ❌ Score insuffisant ({best_score}/100) — aucun résultat retourné")
            return None


# ══════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════

async def main():
    print("=== Pappers Scraper — crawl4ai ===\n")
    company_name = input("Nom de l'entreprise : ").strip()
    address      = input("Adresse (optionnel) : ").strip() or None
    path = await scrape_company(company_name, address)
    if path:
        print(f"\nFichier raw prêt : {path}")
    else:
        print("\n❌ Aucun résultat sauvegardé")


if __name__ == "__main__":
    asyncio.run(main())