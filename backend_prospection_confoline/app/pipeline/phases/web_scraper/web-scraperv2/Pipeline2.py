"""
Pipeline2.py — Stratégie B : Scrape tout d'abord, puis extraction anti-hallucination
======================================================================================
ARCHITECTURE :
  1. Scraper1      → welcome page → Markdown → output/md/
  2. Scraper1      → welcome page → HTML brut → output/html/
  3. Navigation    → link_extractor + LLM scorer → top K URLs
  4. Scraper2      → pages internes → Markdown → output/md/
  5. NLP           → nettoyage et préparation du texte (spaCy)
  6. Extraction    → regex + Ollama (T=0) → validate_presence
  7. Consolidation → fusionner tous les résultats
  8. NLP Enricher  → enrichir les champs null restants
  9. ML Classifier → valider et corriger les outputs (TODO)
  10. JSON final

ZÉRO HALLUCINATION :
  - Ollama température=0, top_p=0.1
  - validate_presence() vérifie chaque valeur dans le markdown original
  - Si absente textuellement → remplacée par null
"""

# ══════════════════════════════════════════════════════════════════
# FIX UTF-8 Windows
# ══════════════════════════════════════════════════════════════════
import sys
import io


import logging
logger = logging.getLogger(__name__)
try:
    sys.stdout = io.TextIOWrapper(sys.__stdout__.buffer, encoding='utf-8', errors='replace', line_buffering=True)
    sys.stderr = io.TextIOWrapper(sys.__stderr__.buffer, encoding='utf-8', errors='replace', line_buffering=True)
except Exception:
    pass

import asyncio
import argparse
import json
import logging
import re
import random
import requests
from collections import Counter
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse, urlunparse
from ML.classifiers import validate_with_ml
from extraction.clean_internals import clean_markdown as nlp_clean, extract_clean_text

from config import (
    OUTPUT_JSON, OUTPUT_FINAL, LOGS_DIR, PROGRESS_FILE,
    OUTPUT_MD,
    STOP_ON_ERROR, SAVE_PARTIAL_RESULTS,
    SCORER_TOP_K, SCORER_MAX_PER_CAT,
    DELAY_BETWEEN_URLS_MIN, DELAY_BETWEEN_URLS_MAX,
    OLLAMA_URL, OLLAMA_MODEL,
)

from acquisition.scraper1      import run as scraper1_run
from acquisition.scraper2      import run as scraper2_run
from acquisition.crawler       import crawl_site
from acquisition.flaresolverr  import scrape_with_flaresolverr
from extraction.extractors     import (
    extract_email, extract_phone, extract_linkedin,
    extract_logo, extract_address, extract_country,
)
from extraction.schema         import to_final_json, build_empty_company, get_region
from navigation.link_extractor import extract_links
from navigation.llm_scorer     import (
    LLMScorer,
    scored_links_to_dict,
    scored_links_to_rich_dict,
)

# ── Dossiers output ───────────────────────────────────────────────────────────
BASE_DIR    = Path(__file__).parent
OUTPUT_HTML = BASE_DIR / "output" / "html"


# ══════════════════════════════════════════════════════════════════════════════
# FONCTIONS UTILITAIRES
# ══════════════════════════════════════════════════════════════════════════════

def _url_to_slug(url: str) -> str:
    """Convertit une URL en slug de fichier valide."""
    return (
        url.replace("https://", "")
           .replace("http://", "")
           .replace("/", "_")
           .replace(".", "_")
    )


# ══════════════════════════════════════════════════════════════════════════════
# PHASE D'EXTRACTION — FONCTIONS CŒUR
# ══════════════════════════════════════════════════════════════════════════════

def clean_markdown(raw_md: str) -> str:
    """
    Nettoyage lourd du markdown pour l'extraction LLM.
    Supprime : menus, footers légaux, blocs cookies, images,
               répétitions de navigation, balises HTML résiduelles.
    """
    lines = raw_md.splitlines()
    cleaned = []

    NAV_PATTERNS = re.compile(
        r'^(?:Home|Accueil|Contact|Contacts|Careers|Carrières|Investors|Actionnaires|'
        r'About us|À propos|Services|Solutions|Products|Produits|Resources|Ressources|'
        r'Blog|News|Actualités|Events|Événements|Press|Presse|Legal|Légal|Privacy|'
        r'Cookie|Cookies|Terms|CGU|CGV|Mentions légales|RGPD|GDPR|'
        r'Login|Logout|Sign in|Sign up|Register|Mon compte|'
        r'Menu|Navigation|Toggle|Hamburger|Skip to|'
        r'Follow us|Suivez-nous|Social media|Newsletter|Subscribe|'
        r'All rights reserved|Copyright|©|\| \d{4}|Powered by)'
        r'\s*$',
        re.IGNORECASE
    )

    SKIP_BLOCK_START = re.compile(
        r'(?:cookie policy|politique de cookies|we use cookies|'
        r'accept all cookies|gérer les cookies|cookies nécessaires|'
        r'cookies statistiques|cookies tiers|gérer le consentement|'
        r'footer|pied de page)',
        re.IGNORECASE
    )

    skip_block = False
    prev_blank  = 0

    for line in lines:
        stripped = line.strip()

        if SKIP_BLOCK_START.search(stripped):
            skip_block = True
        if skip_block:
            if not stripped:
                skip_block = False
            continue

        if re.match(r'^<[^>]+>$', stripped):
            continue
        if re.match(r'^\s*!\[.*?\]\(.*?\)\s*$', stripped):
            continue
        if re.match(r'^\s*\[.*?\]\(.*?\)\s*$', stripped) and len(stripped) < 80:
            continue
        if NAV_PATTERNS.match(stripped):
            continue

        if not stripped:
            prev_blank += 1
            if prev_blank > 1:
                continue
        else:
            prev_blank = 0

        cleaned.append(line)

    return "\n".join(cleaned).strip()


def extract_regex(md_text: str) -> dict:
    """
    Extrait les champs simples par regex depuis le markdown brut.
    Retourne un dict avec tous les champs extractibles par regex.
    """
    # founded_year
    founded_year = None
    fy_match = re.search(
        r'(?:since|founded|created|established|incorporated|fondée?|créée?)\s+(?:in\s+)?(\d{4})',
        md_text, re.IGNORECASE
    )
    if fy_match:
        year = int(fy_match.group(1))
        if 1900 <= year <= 2030:
            founded_year = year

    # company_size
    company_size = None
    cs_match = re.search(
        r'(\d[\d\s]*[\d]+)\s*(?:\+)?\s*(?:employees|collaborateurs|ingénieurs|experts|consultants|personnes)',
        md_text, re.IGNORECASE
    )
    if cs_match:
        raw    = cs_match.group(1).replace('\n', ' ').strip()
        digits = re.sub(r'\D', '', raw)
        company_size = int(digits) if digits else None

    # clients depuis alt-text logos carousel
    clients_logos = []
    logo_section  = re.search(
        r'((?:!\[[^\]]{2,40}\]\(https?://[^\)]+\)\s*){3,})',
        md_text
    )
    if logo_section:
        alts = re.findall(r'!\[([^\]]{2,40})\]\(https?://[^\)]+\)', logo_section.group(1))
        _SKIP       = {'xxx', '', 'logo', 'icon', 'image', 'img'}
        _BLACKLIST  = {
            'general', 'national', 'france', 'one bank', 'group',
            'bank', 'insurance', 'the', 'and', 'logo', 'pastille'
        }
        for alt in alts:
            clean = re.sub(r'\s*(logo|Logo|LOGO)\s*', '', alt).strip()
            clean = re.sub(r'[-_]', ' ', clean).strip()
            clean = re.sub(r'\s*Hover$', '', clean, flags=re.IGNORECASE).strip()
            clean = clean.strip('- ')
            if (clean.lower() not in _SKIP
                    and clean.lower() not in _BLACKLIST
                    and len(clean) > 2):
                clients_logos.append(clean)

    return {
        "email":         extract_email(md_text),
        "phone":         extract_phone(md_text),
        "linkedin_url":  extract_linkedin(md_text),
        "logo_url":      extract_logo(md_text),
        "address":       extract_address(md_text),
        "country":       extract_country(md_text),
        "founded_year":  founded_year,
        "company_size":  company_size,
        "clients_logos": clients_logos or None,
    }


# ── Prompt Ollama (few-shot, température=0) ───────────────────────────────────
_OLLAMA_PROMPT_TEMPLATE = """Tu es un extracteur de données professionnel. Tu ne dois JAMAIS inventer ou halluciner une information absente du texte. Si une donnée n'est pas explicitement mentionnée, tu réponds null.

Voici le texte (markdown nettoyé d'une page web d'entreprise) :

\"\"\"
{markdown_nettoye}
\"\"\"

Extrais les champs suivants au format JSON. Respecte strictement les règles ci-dessous :

RÈGLES :
- Température = 0 (aucune créativité).
- Ne jamais utiliser ta connaissance interne du monde.
- Services : liste des prestations ou produits explicitement listés.
- Clients : liste des noms d'entreprises citées comme clients ou références (ex: "nous accompagnons AXA"). Ne pas inclure la société elle-même. Ne pas inclure les partenaires technologiques.
- Founded_year : année de création si un nombre à 4 chiffres entre 1900 et 2030 apparaît près de "fondé", "créé", "since", "established", "founded", "created", "incorporated", "our story", "histoire". Exemples valides : "Since 2006", "Created in 2006", "founded in 2006", "established in 1998".
- Technologies : liste des technologies, plateformes, langages, frameworks, outils que l'entreprise UTILISE ou VEND. Inclure les produits logiciels propriétaires et les partenaires technologiques (AWS, SAP, Salesforce...). NE PAS inclure les concurrents mentionnés comme alternatives (ex: "nous remplaçons Slack, Zoom" → ne pas extraire Slack, Zoom).
- Company_size : nombre d'EMPLOYÉS ou COLLABORATEURS uniquement. NE PAS confondre avec le nombre de clients.
- Toute valeur qui n'apparaît pas TEXTUELLEMENT dans le markdown doit être null.

Exemple 1 :
Texte : "Société Générale propose des services bancaires. Founded in 1864. 150 000 collaborateurs. Utilise AWS et Java."
Réponse :
{{"company_name": "Société Générale", "services": ["services bancaires"], "clients": null, "technologies": ["AWS", "Java"], "founded_year": 1864, "company_size": 150000}}

Exemple 2 :
Texte : "Nous accompagnons Airbus et Dassault. Notre expertise : IA, cloud. Effectif : 2000."
Réponse :
{{"company_name": null, "services": ["IA", "cloud"], "clients": ["Airbus", "Dassault"], "technologies": null, "founded_year": null, "company_size": 2000}}

Exemple 3 :
Texte : "Bienvenue chez MyCorp. Pas d'autre info."
Réponse :
{{"company_name": "MyCorp", "services": null, "clients": null, "technologies": null, "founded_year": null, "company_size": null}}

RÉPONDS UNIQUEMENT AVEC LE JSON, SANS AUCUN TEXTE AVANT OU APRÈS."""


def call_ollama(md_clean: str, model: str = OLLAMA_MODEL, logger: logging.Logger = None) -> dict:
    """
    Appelle Ollama en local (API http://localhost:11434/api/generate).
    Température=0, top_p=0.1 — aucune créativité.
    """
    log = logger or logging.getLogger(__name__)

    MAX_CHARS = 8000
    if len(md_clean) > MAX_CHARS:
        md_clean = md_clean[:MAX_CHARS] + "\n\n[... tronqué ...]"

    prompt  = _OLLAMA_PROMPT_TEMPLATE.format(markdown_nettoye=md_clean)
    payload = {
        "model":  model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": 0,
            "top_p":       0.1,
            "do_sample":   False,
            "num_predict": 512,
        }
    }

    try:
        resp = requests.post(
            f"{OLLAMA_URL}/api/generate",
            json=payload,
            timeout=120
        )
        resp.raise_for_status()
        raw_response = resp.json().get("response", "")
        raw_response = re.sub(r'^```json\s*', '', raw_response.strip())
        raw_response = re.sub(r'\s*```$',     '', raw_response.strip())
        parsed = json.loads(raw_response)
        log.info(f"  [Ollama] extraction OK : {list(parsed.keys())}")
        return parsed

    except json.JSONDecodeError as e:
        log.warning(f"  [Ollama] JSON invalide : {e} | réponse brute : {raw_response[:200]}")
        return {}
    except requests.RequestException as e:
        log.error(f"  [Ollama] Erreur réseau : {e}")
        return {}
    except Exception as e:
        log.error(f"  [Ollama] Erreur inattendue : {e}")
        return {}


def validate_presence(extracted_dict: dict, original_md: str, logger: logging.Logger = None) -> dict:
    """
    Vérifie textuellement chaque valeur issue du LLM dans le markdown original.
    Si une valeur n'est pas trouvée → remplacée par None (zéro hallucination).
    """
    log       = logger or logging.getLogger(__name__)
    validated = {}

    for field, value in extracted_dict.items():
        if value is None:
            validated[field] = None
            continue

        if isinstance(value, str):
            if len(value.strip()) < 2:
                validated[field] = None
                continue
            clean_val = value.lower().replace(' ', '').replace('-', '')
            clean_md = original_md.lower().replace(' ', '').replace('-', '').replace('*', '')
            val_norm = re.sub(r'[\s\-_]+', ' ', value.lower().strip())
            md_norm = re.sub(r'[\s\-_]+', ' ', original_md.lower())
            if val_norm in md_norm or value.lower() in original_md.lower():
                validated[field] = value
            else:
                log.warning(f"  [validate] HALLUCINATION — '{field}' : '{value}' absent → null")
                validated[field] = None

        elif isinstance(value, list):
            validated_list = []
            for item in value:
                if not isinstance(item, str) or len(item.strip()) < 2:
                    continue
                item_norm = re.sub(r'[\s\-_]+', ' ', item.lower().strip())
                md_norm = re.sub(r'[\s\-_]+', ' ', original_md.lower())
                if item_norm in md_norm or item.lower() in original_md.lower():
                    validated_list.append(item)
                else:
                    log.warning(f"  [validate] HALLUCINATION — '{field}' item '{item}' absent → supprimé")
            validated[field] = validated_list if validated_list else None

        elif isinstance(value, (int, float)):
            str_val = str(int(value))
            if field == "founded_year":
                # L'année doit apparaître PRÈS d'un mot-clé de fondation
                pattern = re.compile(
                    rf'(?:since|founded|created|established|incorporated|fondée?|créée?)\s+(?:in\s+)?{str_val}',
                    re.IGNORECASE
                )
                if pattern.search(original_md):
                    validated[field] = value
                else:
                    log.warning(f"  [validate] HALLUCINATION — 'founded_year' : '{value}' sans contexte → null")
                    validated[field] = None
            else:
                if str_val in original_md:
                    validated[field] = value
                else:
                    log.warning(f"  [validate] HALLUCINATION — '{field}' : '{value}' absent → null")
                    validated[field] = None

        else:
            validated[field] = value

    return validated


def consolidate_results(results_per_page: list) -> dict:
    """
    Fusionne les extractions de toutes les pages :
    - Scalaires : valeur la plus fréquente (Counter)
    - Listes : union sans doublons
    - clients_logos mergés dans clients
    """
    if not results_per_page:
        return {}

    final         = dict(results_per_page[0])
    SCALAR_FIELDS = ["company_name", "email", "phone", "linkedin_url", "logo_url",
                     "address", "country", "founded_year", "company_size"]
    LIST_FIELDS   = ["services", "clients", "technologies", "clients_logos"]

    scalar_values: dict[str, list] = {f: [] for f in SCALAR_FIELDS}
    list_accum:    dict[str, list] = {f: [] for f in LIST_FIELDS}

    for page_result in results_per_page:
        for field in SCALAR_FIELDS:
            val = page_result.get(field)
            if val is not None and str(val).strip():
                scalar_values[field].append(val)
        for field in LIST_FIELDS:
            items = page_result.get(field)
            if items and isinstance(items, list):
                list_accum[field].extend(items)

    # Scalaires : valeur la plus fréquente
    for field in SCALAR_FIELDS:
        vals = scalar_values[field]
        if not vals:
            final[field] = final.get(field)
            continue
        try:
            if len(vals) == 1:
                final[field] = vals[0]
            else:
                most_common = Counter(str(v) for v in vals).most_common(1)[0][0]
                for v in vals:
                    if str(v) == most_common:
                        final[field] = v
                        break
        except Exception:
            final[field] = vals[0]

    # Listes : union sans doublons
    for field in LIST_FIELDS:
        items = list_accum[field]
        if not items:
            continue
        seen: set[str] = set()
        deduped: list[str] = []
        for item in items:
            key = item.lower().strip()
            if key not in seen:
                seen.add(key)
                deduped.append(item)
        final[field] = deduped[:15] if deduped else final.get(field)

    # Merger clients_logos dans clients
    logos = final.pop("clients_logos", None)
    if logos:
        existing = final.get("clients") or []
        seen     = {c.lower().strip() for c in existing}
        for c in logos:
            if c.lower().strip() not in seen:
                existing.append(c)
                seen.add(c.lower().strip())
        final["clients"] = existing[:15]

    return final


# ══════════════════════════════════════════════════════════════════════════════
# SAUVEGARDE HTML
# ══════════════════════════════════════════════════════════════════════════════

def save_html(url: str, html_content: str) -> Path:
    OUTPUT_HTML.mkdir(parents=True, exist_ok=True)
    slug      = _url_to_slug(url)
    html_path = OUTPUT_HTML / f"{slug}.html"
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    return html_path


# ══════════════════════════════════════════════════════════════════════════════
# ORCHESTRATION SCRAPING
# ══════════════════════════════════════════════════════════════════════════════

async def scrape_all(url: str, logger: logging.Logger) -> tuple[list[Path], dict]:
    """
    Orchestration complète du scraping (Stratégie B) :
    1. Scraper1 → welcome page → Markdown + HTML
    2. Navigation intelligente → top K URLs internes
    3. Scraper2 → pages internes → Markdown
    """
    metadata: dict = {"scrape_method": "crawl4ai", "internal_urls": {}, "scored_navigation": {}}

    # ── PHASE 1 : Welcome page ─────────────────────────────────────────────
    logger.info("PHASE 1 — Scraper1 (welcome page + HTML)")
    result1 = await scraper1_run(url)
    if not result1:
        raise RuntimeError(f"Scraper1 échec total sur {url}")

    md_path_welcome, scrape_method = result1
    metadata["scrape_method"] = scrape_method
    logger.info(f"  OK markdown : {md_path_welcome}  [méthode: {scrape_method}]")

    # ── PHASE 1b : Sauvegarde HTML ────────────────────────────────────────
    logger.info("PHASE 1b — Sauvegarde HTML welcome page")
    try:
        from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig
        from config import USER_AGENTS, CRAWL4AI_HEADLESS, CRAWL4AI_DELAY, CRAWL4AI_TIMEOUT

        _browser_cfg = BrowserConfig(
            headless=CRAWL4AI_HEADLESS,
            viewport_width=1280,
            viewport_height=800,
            user_agent=random.choice(USER_AGENTS)
        )
        _run_cfg = CrawlerRunConfig(
            word_count_threshold=5,
            wait_until="domcontentloaded",
            delay_before_return_html=CRAWL4AI_DELAY,
            page_timeout=CRAWL4AI_TIMEOUT,
        )
        async with AsyncWebCrawler(config=_browser_cfg) as _crawler:
            _res = await _crawler.arun(url, config=_run_cfg)
            if _res.success and _res.html:
                html_path = save_html(url, _res.html)
                metadata["html_path"] = str(html_path)
                logger.info(f"  OK HTML sauvegardé : {html_path}")
            else:
                logger.warning("  HTML non disponible via Crawl4AI — skip")
    except Exception as e:
        logger.warning(f"  Sauvegarde HTML échouée (non bloquant) : {e}")

    # ── PHASE 2 : Navigation intelligente ─────────────────────────────────
    logger.info("PHASE 2 — Navigation (link_extractor + LLM scorer)")
    raw_md_welcome = md_path_welcome.read_text(encoding="utf-8")
    base_url       = "/".join(url.split("/")[:3]).lower()

    links = extract_links(raw_md_welcome, base_url=base_url)
    if links:
        scorer  = _get_scorer()
        results = scorer.score_links(
            links,
            top_k=SCORER_TOP_K,
            max_per_cat=SCORER_MAX_PER_CAT,
            base_url=base_url,
        )
        metadata["internal_urls"]     = scored_links_to_dict(results)
        metadata["scored_navigation"] = scored_links_to_rich_dict(results)
        logger.info(f"  {len(results)} pages sélectionnées :")
        for cat, d in metadata["scored_navigation"].items():
            logger.info(f"    [{cat}] score={d['score']}  {d['url']}")
    else:
        logger.warning("  Aucun lien interne trouvé — scraping welcome seulement")

    # ── PHASE 3 : Scraper2 — pages internes ──────────────────────────────
    md_paths: list[Path] = [md_path_welcome]

    if metadata["internal_urls"]:
        logger.info(f"PHASE 3 — Scraper2 (pages internes | méthode: {scrape_method})")

        _company_stub = {
            "website_url":       base_url,
            "raw_markdown":      raw_md_welcome,
            "internal_urls":     metadata["internal_urls"],
            "scored_navigation": metadata["scored_navigation"],
            "secondary_pages":   {},
        }

        try:
            _company_stub = await scraper2_run(_company_stub, scrape_method)
            pages_ok = sum(
                1 for v in _company_stub.get("secondary_pages", {}).values()
                if v != "failed"
            )
            logger.info(f"  OK : {pages_ok}/{len(metadata['internal_urls'])} pages scrapées")
        except Exception as e:
            logger.error(f"  Scraper2 erreur : {e}")
            _company_stub["secondary_pages"] = {}

        OUTPUT_MD.mkdir(parents=True, exist_ok=True)
        slug_base = _url_to_slug(url)

        for category, raw_md in _company_stub.get("secondary_pages", {}).items():
            if not raw_md or raw_md == "failed":
                continue
            md_filename  = f"{slug_base}_{category}.md"
            md_page_path = OUTPUT_MD / md_filename
            try:
                md_page_path.write_text(raw_md, encoding="utf-8")
                md_paths.append(md_page_path)
                logger.info(f"  Sauvegardé : {md_page_path.name}")
            except Exception as e:
                logger.warning(f"  Erreur sauvegarde [{category}] : {e}")

    metadata["md_paths"] = [str(p) for p in md_paths]
    return md_paths, metadata


# ══════════════════════════════════════════════════════════════════════════════
# ORCHESTRATION EXTRACTION
# ══════════════════════════════════════════════════════════════════════════════

def extract_all(md_paths: list[Path], metadata: dict, logger: logging.Logger) -> dict:
    
    """
    Pipeline d'extraction complet :

    Pour chaque fichier markdown :
      [NLP]     → extract_clean_text() — prépare le texte pour Ollama
      [Regex]   → extract_regex()      — champs structurés (email, phone, ...)
      [Ollama]  → call_ollama()        — extraction sémantique (T=0)
      [Fusion]  → regex prioritaires sur LLM
      [Validate]→ validate_presence()  — anti-hallucination

    Puis :
      [Consolidate] → consolidate_results() — fusion toutes pages
      [NLP Enrich]  → enrich_with_nlp()     — enrichir champs null restants
      [ML]          → validate_with_ml()    — TODO : validation ML classifier
    """
    
    results_per_page: list[dict] = []

    for idx, md_path in enumerate(md_paths):
        
        page_label = "welcome" if idx == 0 else md_path.stem.split("_")[-1]
        logger.info(f"  [extract] Page [{page_label}] : {md_path.name}")

        try:
            original_md = md_path.read_text(encoding="utf-8")
        except Exception as e:
            logger.error(f"  [extract] Lecture impossible : {md_path} — {e}")
            continue

        # ── Étape 1 : NLP — nettoyage et préparation pour Ollama ─────────
        nlp_ready = extract_clean_text(nlp_clean(original_md))

        # ── Étape 2 : Regex — sur le markdown brut ────────────────────────
        regex_result = extract_regex(original_md)
        logger.info(f"    [regex] email={regex_result.get('email')} | phone={regex_result.get('phone')}")

        # ── Étape 3 : Ollama — sur le texte préparé par NLP ──────────────
        logger.info(f"    [Ollama] appel sur {len(nlp_ready)} chars...")
        llm_result = call_ollama(nlp_ready, logger=logger)

        # ── Étape 4 : Fusion — regex prioritaires sur LLM ────────────────
        merged = {}
        merged.update(llm_result)
        for field, val in regex_result.items():
            if val is not None:
                merged[field] = val

        # ── Étape 5 : Validation anti-hallucination ───────────────────────
        logger.info("    [validate] Vérification anti-hallucination...")
        validated = validate_presence(merged, original_md, logger=logger)

        validated["_source_page"] = page_label
        results_per_page.append(validated)

        logger.info(
            f"    [extract] company_name={validated.get('company_name')} | "
            f"services={len(validated.get('services') or [])} | "
            f"clients={len(validated.get('clients') or [])}"
        )

    if not results_per_page:
        logger.error("  [extract] Aucun résultat valide — retour dict vide")
        return {}

    # ── Consolidation finale ──────────────────────────────────────────────
    logger.info("  [consolidate] Fusion de toutes les pages...")
    final = consolidate_results(results_per_page)

    # ── NLP Enrichissement — champs null restants ─────────────────────────
    logger.info("  [NLP] Enrichissement des champs null...")
    try:
        from extraction.nlp_enricher import enrich_with_nlp
        final["md_paths"] = [str(p) for p in md_paths]
        final = enrich_with_nlp(final)
    except Exception as e:
        logger.warning(f"  [NLP] Enrichissement échoué (non bloquant) : {e}")

    # ── ML Classifier — validation et correction ──────────────────────────
    #try:
    #    final = validate_with_ml(final, logger=logger)
    #except Exception as e:
    #  logger.warning(f"  [ML] Classifier échoué (non bloquant) : {e}")

    # ── Métadonnées navigation ─────────────────────────────────────────────
    final["scored_navigation"] = metadata.get("scored_navigation", {})
    final["scrape_method"]     = metadata.get("scrape_method", "unknown")

    # Déduire website_url si absent
    if not final.get("website_url") and metadata.get("md_paths"):
        try:
            first_md   = Path(metadata["md_paths"][0])
            slug_parts = first_md.stem.replace("www_", "").split("_")
            final["website_url"] = "https://www." + ".".join(slug_parts[:2])
        except Exception:
            pass

    # Region depuis pays
    if not final.get("region") and final.get("country"):
        final["region"] = get_region(final["country"])

    # Fallback company_name depuis URL
    if not final.get("company_name"):
        try:
            parsed = urlparse(final.get("website_url", ""))
            netloc = parsed.netloc or parsed.path
            name   = netloc.replace("www.", "").split(".")[0].upper()
            final["company_name"] = name
            logger.info(f"  [fallback] company_name depuis URL : {name}")
        except Exception:
            pass

    return final


# ══════════════════════════════════════════════════════════════════════════════
# POST-PROCESSING FINAL
# ══════════════════════════════════════════════════════════════════════════════

def post_process(company: dict, logger: logging.Logger) -> dict:
    """
    Nettoyage et validation finale du dict company.
    Appliqué après extract_all().
    """
    # Nettoyage adresse
    if company.get("address"):
        company["address"] = re.sub(r'\s*\[[^\]]*\](?:\([^)]*\))?', '', company["address"]).strip()
        company["address"] = re.sub(r'\s*,?\s*\(https?://[^\)]*\)?', '', company["address"]).strip()
        if not company["address"]:
            company["address"] = None

    _TEAM_NOISE = re.compile(
    r'(?:contact us|management team|solutions llc|'
    r'certification|report|programs?)',
    re.IGNORECASE
)
    if company.get('team_members'):
        clean_team = []
        seen_names = set()
        _GEO = {'apac', 'emea', 'mena', 'us', 'uk', 'americas', 'europe', 'asia'}
        for m in company['team_members']:
            if not isinstance(m, dict):
                continue
            name = m.get('name', '').strip()
            title = m.get('title', '').strip()
            if not name or not title:
                continue
            if _TEAM_NOISE.search(name) or _TEAM_NOISE.search(title):
                continue
            if '######' in title or 'LinkedIn' in title:
                continue
            if len(name.split()) > 4:
                continue
            if any(w.lower() in _GEO for w in name.split()):
                if any(w.lower() in _GEO for w in title.split()):
                    continue
            if name.lower() in seen_names:
                continue
            seen_names.add(name.lower())
            clean_team.append({'name': name, 'title': title})
        company['team_members'] = clean_team or None

    # Rejeter faux partenaires (réseaux sociaux)
    _SOCIAL_NOISE = {
        "facebook", "instagram", "linkedin", "twitter",
        "youtube", "tiktok", "x.com", "x", "whatsapp"
    }
    if company.get("partners"):
        company["partners"] = [
            p for p in company["partners"]
            if isinstance(p, str) and p.lower().strip() not in _SOCIAL_NOISE
        ] or None

    # Rejeter clients = slogans numériques
    _CLIENT_SLOGAN = re.compile(
        r'\d+\+?\s*(?:trusted|clients|customers|entreprises|références)',
        re.IGNORECASE
    )
    # Rejeter clients = partenaires technologiques connus
    _TECH_PARTNERS = {
        'google cloud', 'microsoft', 'aws', 'servicenow', 'atlassian',
        'databricks', 'mulesoft', 'outsystems', 'snowflake', 'salesforce',
        'oracle', 'sap', 'ibm', 'vmware', 'cisco', 'nutanix', 'veeam',
        'fortinet', 'sentinelone', 'azure', 'google', 'amazon'
    }
    _MD5_HASH    = re.compile(r'^[a-f0-9]{32}$', re.IGNORECASE)
    _UI_NOISE    = re.compile(
        r'(?:pause|play|video|report|certification|program|'
        r'download|click|watch|view|read more|learn more)',
        re.IGNORECASE
    )
    if company.get("clients"):
        company["clients"] = [
            c for c in company["clients"]
            if isinstance(c, str)
            and not _CLIENT_SLOGAN.search(c)
            and not _MD5_HASH.match(c.strip())
            and not _UI_NOISE.search(c.strip())
            and c.lower().strip() not in _TECH_PARTNERS
            and len(c.strip()) > 3
        ] or None

    # Rejeter partners = la société elle-même
    company_name_lower = (company.get("company_name") or "").lower()
    if company.get("partners"):
        company["partners"] = [
            p for p in company["partners"]
            if isinstance(p, str)
            and company_name_lower not in p.lower()
        ] or None

    # Rejeter faux services (navigation, CTA, cookies)
    _SERVICE_NOISE = re.compile(
        r'^\s*(?:'
        r'start your|join us|restez|contactez|cliquez|voir plus|en savoir plus?|'
        r'home|accueil|menu|toggle|lien rapide|découvrez nos|'
        r'relation presse|featured|next steps|'
        r'cookies?\s+\w+|gérer le consentement|'
        r'[\+\(\s]*\d[\d\s\.\-\(\)\+]{7,}'
        r')',
        re.IGNORECASE
    )
    if company.get("services"):
        seen: set[str] = set()
        company["services"] = [
            s for s in company["services"]
            if isinstance(s, str)
            and 4 <= len(s.strip()) <= 80
            and not _SERVICE_NOISE.match(s.strip())
            and s.lower().strip() not in seen
            and not seen.add(s.lower().strip())
        ][:10] or None

    # Rejeter phone placeholder
    if company.get("phone"):
        ph     = company["phone"]
        digits = re.sub(r'\D', '', ph)
        if len(digits) < 8 or 'XXX' in ph or len(set(digits)) <= 3:
            company["phone"] = None

    # Normaliser téléphone
    if company.get("phone"):
        ph = re.sub(r'[\(\)]', '', company["phone"])
        ph = re.sub(r'[^\d\+\s\-]', '', ph)
        ph = re.sub(r'\s{2,}', ' ', ph).strip()
        company["phone"] = ph if len(re.sub(r'\D', '', ph)) >= 8 else None
    # Rejeter faux technologies
    _TECH_NOISE = {
        'cookies', 'cookie', 'newsletter',
        'gdpr', 'rgpd', 'certification', 'label'
    }

    company_name_tech = (company.get('company_name') or '').lower()
    if company.get('technologies'):
        company['technologies'] = [
            t for t in company['technologies']
            if isinstance(t, str)
            and t.lower().strip() not in _TECH_NOISE
            and not any(noise in t.lower() for noise in _TECH_NOISE)
            and t.lower().strip() != company_name_tech
            and 'cookie' not in t.lower()
            and len(t.strip()) > 2
        ] or None
    # Rejeter fake emails
    _FAKE_DOMAINS = {'xxx.com', 'example.com', 'domain.com', 'test.com', 'email.com'}
    if company.get("email"):
        if any(fake in company["email"].lower() for fake in _FAKE_DOMAINS):
            company["email"] = None
    # Rejeter linkedin_url sans slug
    li = company.get("linkedin_url")
    if li:
        if not re.search(r'linkedin\.com/company/[^/\s]+', li):
            company["linkedin_url"] = None
            logger.warning("  [post-process] linkedin_url invalide (sans slug) → null")

    # Country codes → noms complets
    _COUNTRY_MAP = {
        "GB": "United Kingdom", "US": "USA", "DE": "Germany",
        "FR": "France", "IT": "Italy", "ES": "Spain"
    }
    c = company.get("country")
    if c in ("Global", "International"):
        company["country"] = None
    elif c in _COUNTRY_MAP:
        company["country"] = _COUNTRY_MAP[c]

    # Region mapping
    if not company.get("region"):
        _COUNTRY_REGION = {
            "tunisie": "MENA", "tunisia": "MENA",
            "maroc":   "MENA", "morocco": "MENA",
            "algérie": "MENA", "algeria": "MENA",
            "france":  "Europe", "belgique": "Europe",
            "allemagne": "Europe", "spain": "Europe",
            "italy":   "Europe", "uk": "Europe",
        }
        addr_lower = (company.get("address") or "").lower()
        for kw, region in _COUNTRY_REGION.items():
            if kw in addr_lower:
                company["region"] = region
                break
        if not company.get("region"):
            region = get_region(company.get("country") or "")
            company["region"] = region if region else None


    # company_size suspect (< 5 = hallucination)
    cs = company.get("company_size")
    if cs is not None:
        try:
            company["company_size"] = int(re.sub(r'\D', '', str(cs)))
        except (ValueError, TypeError):
            company["company_size"] = None

    # Validation finale
    _REQUIRED = ["company_name", "email", "phone", "address", "region", "services", "technologies"]
    missing   = [f for f in _REQUIRED if not company.get(f)]
    if missing:
        logger.warning(f"  [post-processing] champs vides : {missing}")
    else:
        logger.info("  [post-processing] tous les champs requis présents ✓")

    return company


# ══════════════════════════════════════════════════════════════════════════════
# SINGLETON SCORER
# ══════════════════════════════════════════════════════════════════════════════

_scorer = None

def _get_scorer() -> LLMScorer:
    global _scorer
    if _scorer is None:
        _scorer = LLMScorer()
    return _scorer


# ══════════════════════════════════════════════════════════════════════════════
# LOGGING & PROGRESSION
# ══════════════════════════════════════════════════════════════════════════════

def setup_logging() -> logging.Logger:
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    ts       = datetime.now().strftime('%Y%m%d_%H%M%S')
    log_file = LOGS_DIR / f"pipeline_{ts}.log"
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
        handlers=[
            logging.StreamHandler(),
            logging.FileHandler(log_file, encoding="utf-8"),
        ]
    )
    return logging.getLogger(__name__)


def load_progress() -> dict:
    if PROGRESS_FILE.exists():
        with open(PROGRESS_FILE) as f:
            return json.load(f)
    return {}


def save_progress(progress: dict):
    with open(PROGRESS_FILE, "w") as f:
        json.dump(progress, f, indent=2)


def reset_progress():
    if PROGRESS_FILE.exists():
        PROGRESS_FILE.unlink()


# ══════════════════════════════════════════════════════════════════════════════
# SAUVEGARDE JSON
# ══════════════════════════════════════════════════════════════════════════════

def _save_json(data: dict, version: str, url: str):
    OUTPUT_JSON.mkdir(parents=True, exist_ok=True)
    slug = _url_to_slug(url)
    path = OUTPUT_JSON / f"{slug}_{version}.json"
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)


def _save_final(dataset: list) -> Path:
    OUTPUT_FINAL.mkdir(parents=True, exist_ok=True)
    ts   = datetime.now().strftime("%Y%m%d_%H%M%S")
    path = OUTPUT_FINAL / f"sales_intelligence_{ts}.json"
    clean_dataset = [to_final_json(c) for c in dataset]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(clean_dataset, f, indent=4, ensure_ascii=False)
    return path


# ══════════════════════════════════════════════════════════════════════════════
# PIPELINE PRINCIPAL (STRATÉGIE B)
# ══════════════════════════════════════════════════════════════════════════════

async def process_company(url: str, logger: logging.Logger) -> dict | None:
    """
    Pipeline complet pour une URL :
    1. scrape_all()   → markdowns + HTML welcome
    2. extract_all()  → NLP + regex + Ollama + NLP enrich + ML (TODO)
    3. post_process() → nettoyage final
    4. Sauvegarde JSON
    """
    logger.info("")
    logger.info("=" * 60)
    logger.info("TRAITEMENT : " + url)
    logger.info("=" * 60)

    # Normaliser l'URL
    parsed = urlparse(url)
    if parsed.netloc and not parsed.netloc.startswith("www."):
        url = urlunparse(parsed._replace(netloc="www." + parsed.netloc))
        logger.info(f"  [url] normalisé → {url}")

    # ── ÉTAPE A : SCRAPING ────────────────────────────────────────────────
    try:
        md_paths, metadata = await scrape_all(url, logger)
        logger.info(f"  Scraping terminé : {len(md_paths)} fichier(s) markdown")
        _save_json({"md_paths": [str(p) for p in md_paths], **metadata}, "v2", url)
    except Exception as e:
        import traceback
        logger.error(f"  ÉCHEC scraping : {e}")
        logger.error(traceback.format_exc())
        return None

    # ── ÉTAPE B : EXTRACTION ──────────────────────────────────────────────
    logger.info("EXTRACTION — NLP + Regex + Ollama + Validation")
    try:
        company = extract_all(md_paths, metadata, logger)
        if not company:
            logger.error("  Extraction vide — échec")
            return None

        company["website_url"] = "/".join(url.split("/")[:3]).lower()

        # TLD du domaine = priorité ABSOLUE (écrase extract_country si nécessaire)
        # Raison : le NLP peut capter un bureau régional au lieu du siège
        # Ex: capgemini.com → "Canada" (bureau), mais capgemini.fr → France
        _url_lower = company.get("website_url", "").lower()
        _TLD_PRIORITY = [
            (".tn",     "Tunisia", "MENA"),
            (".fr",     "France",  "Europe"),
            (".ma",     "Morocco", "MENA"),
            (".dz",     "Algeria", "MENA"),
            (".de",     "Germany", "Europe"),
            (".es",     "Spain",   "Europe"),
            (".it",     "Italy",   "Europe"),
            (".be",     "Belgium", "Europe"),
            (".co.uk",  "United Kingdom", "Europe"),
            (".co.za",  "South Africa", "Africa"),
            (".sn",     "Senegal", "Africa"),
        ]
        for _tld, _country, _region in _TLD_PRIORITY:
            if _url_lower.endswith(_tld) or f"{_tld}/" in _url_lower or f"{_tld}?" in _url_lower:
                _old = company.get("country")
                if _old != _country:
                    logger.info(f"  [country] TLD {_tld} → {_country} (était: {_old!r})")
                company["country"] = _country
                company["region"]  = _region
                break
        # Si toujours pas de pays → fallback NLP déjà fait par extract_country()
        if not company.get("country"):
            logger.info("  [country] aucun TLD reconnu — utilise valeur NLP")

        _save_json(company, "v3", url)
        logger.info(f"  Extraction OK : company_name={company.get('company_name')}")

    except Exception as e:
        import traceback
        logger.error(f"  ÉCHEC extraction : {e}")
        logger.error(traceback.format_exc())
        return None

    # ── ÉTAPE C : POST-PROCESSING ─────────────────────────────────────────
    company = post_process(company, logger)

    return company


# ══════════════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════════════

async def main():
    logger = setup_logging()

    parser = argparse.ArgumentParser(description="Sales Intelligence Pipeline — Stratégie B")
    parser.add_argument("--url",    type=str, help="URL unique à traiter")
    parser.add_argument("--batch",  type=str, help="Fichier texte d'URLs (une par ligne)")
    parser.add_argument("--resume", action="store_true", help="Reprendre depuis progress.json")
    args = parser.parse_args()

    if not args.url and not args.batch:
        print("Usage : python Pipeline2.py --url https://... | --batch urls.txt")
        sys.exit(1)

    if args.url:
        urls = [args.url.strip()]
    else:
        batch_file = Path(args.batch)
        if not batch_file.exists():
            print(f"Fichier introuvable : {args.batch}")
            sys.exit(1)
        urls = [
            line.strip()
            for line in batch_file.read_text(encoding="utf-8-sig").splitlines()
            if line.strip() and not line.strip().startswith("#")
        ]

    progress = load_progress() if args.resume else {}
    if not args.resume:
        reset_progress()

    logger.info("Initialisation du scorer LLM (Ollama)...")
    _get_scorer()
    logger.info(f"Scorer LLM prêt — modèle : {OLLAMA_MODEL}")
    logger.info(f"Pipeline démarré (Stratégie B) — {len(urls)} URL(s)")
    logger.info(f"  HTML welcome → {OUTPUT_HTML}")
    logger.info(f"  Markdown     → {OUTPUT_MD}")
    logger.info(f"  JSON final   → {OUTPUT_FINAL}")

    dataset: list[dict] = []
    stats = {"success": 0, "failed": 0, "skipped": 0}

    for i, url in enumerate(urls, 1):
        logger.info(f"[{i}/{len(urls)}] {url}")

        if args.resume and progress.get(url) == "done":
            logger.info("  Déjà traité — skip")
            stats["skipped"] += 1
            continue

        if i > 1:
            delay = random.uniform(DELAY_BETWEEN_URLS_MIN, DELAY_BETWEEN_URLS_MAX)
            logger.info(f"  Pause anti-ban : {delay:.1f}s")
            await asyncio.sleep(delay)

        try:
            company = await process_company(url, logger)

            if company:
                dataset.append(company)
                progress[url] = "done"
                stats["success"] += 1
                logger.info(f"  ✅ SUCCÈS : {url}")
            else:
                progress[url] = "failed"
                stats["failed"] += 1
                logger.error(f"  ❌ ÉCHEC : {url}")
                if STOP_ON_ERROR:
                    save_progress(progress)
                    if dataset:
                        path = _save_final(dataset)
                        logger.info(f"Partiel sauvegardé : {path}")
                    break

        except Exception as e:
            progress[url] = "failed"
            stats["failed"] += 1
            logger.error(f"  Exception sur {url} : {e}")
            if STOP_ON_ERROR:
                save_progress(progress)
                if dataset:
                    path = _save_final(dataset)
                    logger.info(f"Partiel sauvegardé : {path}")
                break

        save_progress(progress)

    if dataset:
        path = _save_final(dataset)
        logger.info(f"Dataset final : {path}")

    logger.info("")
    logger.info("=" * 60)
    logger.info("PIPELINE TERMINÉ — Stratégie B")
    logger.info(f"Succès  : {stats['success']}/{len(urls)}")
    logger.info(f"Échecs  : {stats['failed']}")
    logger.info(f"Skipped : {stats['skipped']}")
    logger.info(f"HTML sauvegardés dans : {OUTPUT_HTML}")
    logger.info("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())