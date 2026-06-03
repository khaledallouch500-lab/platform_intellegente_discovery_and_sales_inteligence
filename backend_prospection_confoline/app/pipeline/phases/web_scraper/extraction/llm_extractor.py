"""
extraction/llm_extractor.py — Extraction LLM (Ollama)
======================================================
Phase 3  : extract_from_welcome() — insights depuis la welcome page
Phase 7a : extract_from_page()    — insights depuis chaque page interne

CORRECTIONS :
  - TOUS les prompts ont leurs accolades JSON échappées {{ }} pour
    éviter KeyError lors de .format(content=...)
  - Seuils de contenu abaissés : 100→30 (welcome), 50→30 (pages)
  - Fallback sur raw_markdown brut quand clean_markdown supprime trop
  - Logs warning quand pages skippées (visibilité debug)
"""

import json
import logging
import re
import requests

from config import OLLAMA_URL, OLLAMA_MODEL, OLLAMA_TIMEOUT
from extraction.clean_internals import clean_markdown
from extraction.schema import merge_into

logger = logging.getLogger(__name__)

_ALLOWED_KEYS = {
    "company_name", "company_size", "founded_year", "country", "region",
    "services", "technologies", "finance", "team_members",
    "partners", "clients", "phone", "email", "address",
}

# ── Nettoyage du texte avant envoi au LLM ─────────────────────────────────────

_SPACED_LETTERS = re.compile(r'\b(?:[A-Za-z] ){4,}[A-Za-z]\b')

def _clean_spaced_text(text: str) -> str:
    cleaned = _SPACED_LETTERS.sub(' ', text)
    return re.sub(r' {2,}', ' ', cleaned).strip()


_NAV_LINE = re.compile(
    r'^(?:Skip to (?:content|main)|'
    r'(?:Capital Markets|Insurance|Banking|Solutions|Products|Services|'
    r'Company|About|Contact|Partners|Resources|News|Blog|'
    r'Technology|Platform|Clients|Team|Management|Leadership|'
    r'Careers|Events|Press|Media)\s*(?:Close|Open)?\s*[>\|]?\s*){3,}$',
    re.IGNORECASE
)

def _strip_nav_header(text: str) -> str:
    if not text:
        return text
    m = re.search(r'\bCareers\s+Home\b', text)
    if m and m.start() > 300:
        home_idx = text.index('Home', m.start())
        return text[home_idx:].strip()
    lines = text.split('\n')
    nav_end = 0
    for i, line in enumerate(lines[:20]):
        stripped = line.strip()
        if not stripped:
            continue
        if _NAV_LINE.match(stripped):
            nav_end = i + 1
        elif nav_end > 0:
            break
    return '\n'.join(lines[nav_end:]).strip()


def _prepare_text(raw_md: str) -> str:
    cleaned = clean_markdown(raw_md)
    cleaned = _clean_spaced_text(_strip_nav_header(cleaned))
    return cleaned


_NULL_PHRASES = re.compile(
    r'^(?:non?\s*sp[eé]cifi[eé][e]?s?|not\s*(?:specified|found|available|mentioned)'
    r'|n/?a|unknown|inconnu[e]?|aucun[e]?|[–\-]\s*$'
    r'|non\s+explicitement\s+mentionn[eé][e]?s?'
    r'|tech\s+non\s+explicitement\s+mentionn[eé][e]?s?'
    r'|<[^>]+>)$',
    re.IGNORECASE
)

def _is_null_value(v) -> bool:
    if v is None or v == "" or v == [] or v == {}:
        return True
    if isinstance(v, str) and _NULL_PHRASES.match(v.strip()):
        return True
    if isinstance(v, list):
        return all(isinstance(x, str) and _NULL_PHRASES.match(x.strip()) for x in v)
    return False


_NOISE_ITEM = re.compile(
    r'customise|reject all|accept all|consent|necessaryalways|'
    r'functional analytics|performance advertisement|'
    r'skip to content|read more|learn more|view all|subscribe|'
    r'contact demo|schedule demo|explore vision',
    re.IGNORECASE
)

def _is_noise_item(s: str) -> bool:
    return bool(_NOISE_ITEM.search(s)) or len(s) > 120


_VALID_NAME = re.compile(
    r'^[A-ZÀ-Ÿ][a-zà-ÿ\-\'\.]{1,25}'
    r'(?:\s+(?:de|van|von|du|le|la|el|al|d\')?'
    r'[A-ZÀ-Ÿ][a-zà-ÿ\-\'\.]{1,25}){1,3}$'
)
_NAV_WORDS = re.compile(
    r'\b(youtube|twitter|linkedin|facebook|instagram|skip|search'
    r'|back|legal|privacy|settings|accept|cookie)\b',
    re.IGNORECASE
)


# ── Prompts ────────────────────────────────────────────────────────────────────
# IMPORTANT : toutes les accolades JSON dans les exemples sont DOUBLÉES {{ }}
# pour éviter KeyError lors de .format(content=...)
# Seul {content} reste simple car c'est la vraie variable à interpoler.

_WELCOME_PROMPT = """\
Tu es un expert en extraction de données B2B.
Analyse cette PAGE D'ACCUEIL et extrais les informations disponibles.

RÈGLES STRICTES :
- Extrais UNIQUEMENT ce qui est EXPLICITEMENT écrit dans le texte.
- Si une info est absente → omets le champ ENTIÈREMENT.
- founded_year : entier UNIQUEMENT si une année exacte est mentionnée.
- company_size : effectif ou fourchette ("11000+", "200-500").
- team_members : SEULEMENT les personnes nommées avec titre explicite.
- NE PAS inventer. NE PAS créer de champs hors de la structure ci-dessous.

STRUCTURE JSON À RETOURNER :
{{
    "company_name"  : "<nom exact de l'entreprise>",
    "company_size"  : "<nombre d'employés exact>",
    "founded_year"  : <année de création exacte, entier>,
    "country"       : "<pays exact>",
    "region"        : "<Europe | MENA | North America | Asia Pacific | Africa | South America>",
    "services"      : ["<service exact 1>", "<service exact 2>"],
    "technologies"  : ["<technologie exacte 1>"],
    "finance"       : {{
    "revenue"         : "<revenu exact avec devise>",
    "chiffre_affaire" : {{"how_much": "<montant exact>", "year": "<année exacte>"}}
  }},
    "team_members"  : [{{"name": "<Prénom NOM>", "title": "<titre exact>"}}],
    "partners"      : ["<partenaire exact>"],
    "clients"       : ["<client exact>"]
 
}}

PAGE D'ACCUEIL :
{content}

JSON:"""


_PAGE_PROMPTS = {
    "about": """\
Tu analyses une PAGE "À PROPOS" d'un site B2B.
Extrais toutes les infos disponibles sur l'entreprise.

RÈGLES : Extrais UNIQUEMENT ce qui est explicitement écrit. Omets les champs absents.

JSON À RETOURNER :
{{
  "company_name"  : "Nom officiel",
  "founded_year"  : 2001,
  "company_size"  : "11000+",
  "country"       : "France",
  "region"        : "Europe | MENA | ...",
  "services"      : ["Service 1"],
  "technologies"  : ["Tech 1"],
  "team_members"  : [{{"name": "Prénom NOM", "title": "Titre"}}],
  "finance"       : {{"revenue": "50M€", "chiffre_affaire": {{"how_much": "50", "year": "2023"}}}}
}}

CONTENU :
{content}

JSON:""",

    "services": """\
Tu analyses une PAGE "SERVICES / SOLUTIONS" d'un site B2B.
Extrais la liste complète des services et technologies mentionnés.

RÈGLES : Liste uniquement les services/solutions explicitement nommés. Omets les champs absents.
Ne liste PAS les éléments de navigation, cookie banners ou menus.

JSON À RETOURNER :
{{
  "services"     : ["Service ou solution 1", "Service 2"],
  "technologies" : ["Technologie ou framework 1", "Tech 2"]
}}

CONTENU :
{content}

JSON:""",

    "team": """\
Tu analyses une PAGE "ÉQUIPE / LEADERSHIP" d'un site B2B.
Extrais la liste des membres de l'équipe avec leurs titres.

RÈGLES : SEULEMENT les personnes avec un titre explicite. Noms propres uniquement. Omets si absent.

JSON À RETOURNER :
{{
  "team_members" : [
    {{"name": "Prénom NOM", "title": "Titre exact"}}
  ]
}}

CONTENU :
{content}

JSON:""",

    "leadership": """\
Tu analyses une PAGE "LEADERSHIP / DIRECTION" d'un site B2B.
Extrais la liste des dirigeants avec leurs titres.

RÈGLES : SEULEMENT les personnes avec un titre explicite. Noms propres uniquement. Omets si absent.

JSON À RETOURNER :
{{
  "team_members" : [
    {{"name": "Prénom NOM", "title": "Titre exact"}}
  ]
}}

CONTENU :
{content}

JSON:""",

    "clients": """\
Tu analyses une PAGE "CLIENTS / RÉFÉRENCES" d'un site B2B.
Extrais la liste des noms de clients ou références mentionnés.

RÈGLES : Noms d'entreprises/organisations uniquement. Omets si absent.

JSON À RETOURNER :
{{
  "clients" : ["Nom client 1", "Nom client 2"]
}}

CONTENU :
{content}

JSON:""",

    "customers": """\
Tu analyses une PAGE "CLIENTS / CUSTOMERS" d'un site B2B.
Extrais la liste des noms de clients mentionnés.

RÈGLES : Noms d'entreprises/organisations uniquement. Omets si absent.

JSON À RETOURNER :
{{
  "clients" : ["Nom client 1", "Nom client 2"]
}}

CONTENU :
{content}

JSON:""",

    "partners": """\
Tu analyses une PAGE "PARTENAIRES" d'un site B2B.
Extrais la liste des partenaires mentionnés.

RÈGLES : Noms d'entreprises/organisations uniquement. Omets si absent.

JSON À RETOURNER :
{{
  "partners" : ["Nom partenaire 1", "Nom partenaire 2"]
}}

CONTENU :
{content}

JSON:""",

    "contact": """\
Tu analyses une PAGE "CONTACT" d'un site B2B.
Extrais les coordonnées du siège social.

RÈGLES : Extrais UNIQUEMENT ce qui est explicitement écrit. Omets les champs absents.

JSON À RETOURNER :
{{
  "phone"   : "+XX XXX XXX XXX",
  "email"   : "contact@entreprise.com",
  "address" : "Adresse postale complète"
}}

CONTENU :
{content}

JSON:""",

    "default": """\
Tu analyses une PAGE d'un site B2B.
Extrais toutes les informations utiles sur l'entreprise.

RÈGLES : Extrais UNIQUEMENT ce qui est explicitement écrit. Omets les champs absents.

JSON À RETOURNER :
{{
  "company_name"  : "Nom officiel",
  "company_size"  : "11000+",
  "founded_year"  : 2001,
  "country"       : "France",
  "region"        : "Europe | MENA | ...",
  "services"      : ["Service 1"],
  "technologies"  : ["Tech 1"],
  "team_members"  : [{{"name": "Prénom NOM", "title": "Titre"}}],
  "clients"       : ["Client 1"],
  "partners"      : ["Partenaire 1"],
  "phone"         : "+XX XXX",
  "email"         : "contact@...",
  "address"       : "Adresse",
  "finance"       : {{"revenue": "50M€", "chiffre_affaire": {{"how_much": "50", "year": "2023"}}}}
}}

CONTENU :
{content}

JSON:""",
}


# ── Appel Ollama ───────────────────────────────────────────────────────────────

def _call_ollama(prompt: str) -> dict | None:
    try:
        response = requests.post(
            OLLAMA_URL.rstrip("/") + "/api/generate",
            json={
                "model":   OLLAMA_MODEL,
                "prompt":  prompt,
                "format":  "json",
                "stream":  False,
                "options": {"temperature": 0.0},
            },
            timeout=OLLAMA_TIMEOUT,
        )
        response.raise_for_status()
        raw = response.json().get("response", "")
        return _parse_response(raw)
    except requests.exceptions.ConnectionError:
        logger.error("Ollama inaccessible — " + OLLAMA_URL)
        return None
    except Exception as e:
        logger.error("Erreur Ollama : " + str(e))
        return None


def _parse_response(raw: str) -> dict | None:
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass
    return None


# ── Nettoyage du résultat LLM ─────────────────────────────────────────────────

def _clean_result(result: dict) -> dict:
    if not result:
        return {}

    for key in list(result.keys()):
        if key not in _ALLOWED_KEYS:
            del result[key]
            continue

    for key in list(result.keys()):
        if _is_null_value(result[key]):
            del result[key]

    for field in ["services", "clients", "customers", "partners", "technologies"]:
        if isinstance(result.get(field), list):
            cleaned = [
                s.strip() for s in result[field]
                if isinstance(s, str)
                and len(s.strip()) > 2
                and not _NULL_PHRASES.match(s.strip())
                and not _is_noise_item(s.strip())
            ]
            if cleaned:
                result[field] = cleaned
            else:
                del result[field]

    tm = result.get("team_members")
    if tm is not None:
        if not isinstance(tm, list):
            logger.warning(f"  team_members ignoré (type invalide: {type(tm).__name__}={repr(tm)[:40]})")
            result.pop("team_members", None)
        else:
            cleaned = []
            for item in tm:
                if not isinstance(item, dict):
                    continue
                name  = str(item.get("name", "")).strip()
                title = str(item.get("title", "")).strip()
                if not name or not title:
                    continue
                if _NULL_PHRASES.match(name) or _NULL_PHRASES.match(title):
                    continue
                if _NAV_WORDS.search(name):
                    continue
                if not _VALID_NAME.match(name):
                    continue
                cleaned.append({"name": name, "title": title})
            if cleaned:
                result["team_members"] = cleaned
            else:
                result.pop("team_members", None)

    fy = result.get("founded_year")
    if fy is not None:
        try:
            year = int(str(fy).strip())
            if 1900 <= year <= 2030:
                result["founded_year"] = year
            else:
                del result["founded_year"]
        except (ValueError, TypeError):
            result.pop("founded_year", None)

    cs = result.get("company_size")
    if cs is not None:
        cs_str = str(cs).strip()
        m = re.search(r'(\d[\d,]*\+?(?:\s*[-–]\s*\d[\d,]*\+?)?)', cs_str)
        if m:
            result["company_size"] = m.group(1).replace(",", "").strip()
        else:
            result.pop("company_size", None)

    if "finance" in result and isinstance(result["finance"], dict):
        f = result["finance"]
        ca = f.get("chiffre_affaire", {})
        if isinstance(ca, dict):
            if _is_null_value(ca.get("how_much")) and _is_null_value(ca.get("year")):
                f.pop("chiffre_affaire", None)
        if _is_null_value(f.get("revenue")) and not f.get("chiffre_affaire"):
            del result["finance"]

    return result


# ── Fonctions principales ──────────────────────────────────────────────────────

def _get_welcome_content(company: dict) -> str:
    """Récupère le texte welcome — seuil 30 chars, fallback sur raw brut."""
    content = company.get("_welcome_clean_text", "")
    if content and len(content.strip()) >= 30:
        return content

    welcome_data = company.get("welcome_data")
    if isinstance(welcome_data, dict):
        content = welcome_data.get("clean_text", "")
        if content and len(content.strip()) >= 30:
            logger.info("  Fallback welcome_data['clean_text']")
            return content

    raw = company.get("raw_markdown", "")
    if raw:
        content = _prepare_text(raw)
        if content and len(content.strip()) >= 30:
            logger.info(f"  Fallback raw_markdown nettoyé ({len(content)} chars)")
            return content

        # DERNIER RECOURS : raw brut sans nettoyage
        if len(raw.strip()) >= 100:
            logger.warning(f"  Fallback raw_markdown BRUT ({len(raw)} chars) — nettoyage trop agressif")
            return raw[:8000]

    return ""


def extract_from_welcome(company: dict) -> dict:
    """Phase 3 — LLM sur la welcome page."""
    logger.info("  Phase 3 — LLM welcome page")

    content = _get_welcome_content(company)
    if not content:
        logger.warning("  Contenu welcome vide ou trop court — LLM ignoré")
        return company

    content = _clean_spaced_text(content)
    if len(content) > 12000:
        content = content[:12000] + "\n[... tronqué ...]"

    logger.info(f"  Contexte welcome : {len(content)} chars")

    prompt = _WELCOME_PROMPT.format(content=content)
    result = _call_ollama(prompt)
    if not result:
        logger.error("  Ollama n'a pas répondu (welcome) — vérifier : curl " + OLLAMA_URL + "/api/tags")
        return company

    result = _clean_result(result)
    if result:
        merge_into(company, result)
        logger.info(f"  LLM welcome → {len(result)} champs extraits : {list(result.keys())}")
    else:
        logger.warning("  LLM welcome → résultat vide après nettoyage")

    return company


def extract_from_page(page_name: str, raw_markdown: str, company: dict) -> dict:
    """Phase 6 — LLM sur une page interne."""
    if not raw_markdown or raw_markdown == "failed":
        logger.warning(f"  LLM page [{page_name}] — raw_markdown vide/failed, skip")
        return company

    content = _prepare_text(raw_markdown)

    if not content or len(content.strip()) < 30:
        if len(raw_markdown.strip()) >= 200:
            logger.warning(f"  LLM page [{page_name}] — nettoyage trop agressif, fallback raw")
            content = raw_markdown[:8000]
        else:
            logger.warning(f"  LLM page [{page_name}] — contenu trop court, skip")
            return company

    if len(content) > 10000:
        content = content[:10000] + "\n[... tronqué ...]"

    prompt_template = _PAGE_PROMPTS.get(page_name, _PAGE_PROMPTS["default"])
    prompt = prompt_template.format(content=content)

    result = _call_ollama(prompt)
    if not result:
        logger.warning(f"  LLM page [{page_name}] — pas de réponse Ollama")
        return company

    result = _clean_result(result)
    if result:
        merge_into(company, result)
        logger.info(f"  LLM [{page_name}] → {len(result)} champs extraits : {list(result.keys())}")
    else:
        logger.warning(f"  LLM [{page_name}] → résultat vide après nettoyage")

    return company