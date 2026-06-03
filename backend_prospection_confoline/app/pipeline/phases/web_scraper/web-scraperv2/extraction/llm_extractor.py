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
from unittest import result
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
    r'contact demo|schedule demo|explore vision|'
    r'^web\s+(?:black|blanc|noir|white|gris|gray|rouge|red|bleu|blue)|'
    r'^caroussel|^carousel|^slider|^pastille|^logo\s+|^icon\s+|'
    r'^web\s+|^img\s+|^image\s+|^btn\s+',
    re.IGNORECASE
)

_CSS_ARTIFACT = re.compile(
    r'^(?:WEB\s+(?:Black|Blanc|Noir|White|Gris|Gray|Rouge|Red|Bleu|Blue|noir|blanc)\s+|'
    r'WEB\s+[A-Z][a-z]+\s+|'
    r'caroussel?\s+|carousel?\s+|'
    r'pastille\s+|logo\s+|icon\s+|'
    r'WEB\s+[àâäéèêëîïôöùûüç\w]+\s+)',
    re.IGNORECASE
)

def _is_noise_item(s: str) -> bool:
    if bool(_NOISE_ITEM.search(s)) or len(s) > 120:
        return True
    if bool(_CSS_ARTIFACT.match(s)):
        return True
    # Rejeter si commence par "WEB " suivi de couleur ou mot CSS
    if re.match(r'^WEB\s+', s, re.IGNORECASE):
        return True
    return False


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
Tu es un expert en extraction de donnees B2B.
Analyse cette PAGE D'ACCUEIL et extrais les informations disponibles.

REGLE company_name :
- Cherche UNIQUEMENT dans le H1 (ligne commencant par #) ou le footer copyright
- Exemple footer : "2026 satoripop. All rights reserved" -> company_name = "Satoripop"
- Exemple H1 : "# Satoripop, Technologies that solve..." -> company_name = "Satoripop"
- "AI Augmented Company" est un SLOGAN de menu -- NE PAS utiliser comme company_name
- Si aucun nom evident -> omets le champ

REGLES STRICTES :
- Extrais UNIQUEMENT ce qui est EXPLICITEMENT ecrit dans le texte.
- Si une info est absente -> omets le champ ENTIEREMENT.
- founded_year : entier UNIQUEMENT si une annee exacte est mentionnee.
- company_size : effectif ou fourchette ("11000+", "200-500").
- team_members : SEULEMENT les personnes nommees avec titre explicite.
- NE PAS inventer. NE PAS creer de champs hors de la structure ci-dessous.
- Si info ABSENTE du texte, OMETS le champ completement.
- NE JAMAIS recopier les valeurs d'exemple entre < > ou celles du template.
- NE JAMAIS inventer de noms de personnes, d'annees, de montants, d'effectifs.
- Prefere JSON VIDE a des valeurs inventees.

STRUCTURE JSON A RETOURNER :
{{
    "company_name"  : "<nom exact de l'entreprise>",
    "country"       : "<pays exact>",
    "region"        : "<Europe | MENA | North America | Asia Pacific | Africa | South America>",
    "services"      : ["<service exact 1>", "<service exact 2>"],
    "technologies"  : ["<technologie exacte 1>"],
    "finance" : {{
        "revenue"         : "<revenu exact avec devise>",
        "chiffre_affaire" : {{"how_much": "<montant exact>", "year": "<annee exacte>"}}
    }},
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
  "founded_year"  : <année exacte, entier>,
  "company_size"  : "<effectif exact>",
  "country"       : "France",
  "region"        : "Europe | MENA | ...",
  "services"      : ["Service 1"],
  "technologies"  : ["Tech 1"],
}}

CONTENU :
{content}

JSON:""",
"services": """\
Tu analyses une PAGE "SERVICES / SOLUTIONS" d'un site B2B.
Extrais les services ET toutes les technologies/domaines techniques mentionnés.

RÈGLES STRICTES :
- "services" : noms de services, offres, prestations (titres ## et ###).
- "technologies" : TOUS les outils et domaines techniques mentionnés dans
  le texte ET les titres ### (ex: Observability, AIOps, Cybersecurity,
  IT Service Management, Application Delivery Management).
  Ne te limite PAS à la première phrase — lis l'intégralité du contenu.
- INTERDIT dans "services" : phrases completes, slogans marketing,
  valeurs entreprise ("People-First", "Future-Proof", "World-Class"),
  telephones, emails, URLs, boutons CTA, navigation.
- Maximum 60 caracteres par service.
- Omets les champs si aucune valeur trouvée.

JSON À RETOURNER :
{{
  "services"     : ["Nom service 1", "Nom service 2"],
  "technologies" : ["Nom techno 1", "Nom techno 2"]
}}

CONTENU :
{content}

JSON:""",


   "team": """\
Cette page ne doit PAS être analysée. Retourne un JSON VIDE.

CONTENU :
{content}

JSON: {{}}""",

    "team": """\
Cette page ne doit PAS être analysée. Retourne un JSON VIDE.

CONTENU :
{content}

JSON: {{}}""",
    "clients": """\
Tu analyses une PAGE "CLIENTS / RÉFÉRENCES" d'un site B2B.
Extrais UNIQUEMENT les noms d'entreprises clientes.

REGLES STRICTES :
- Retourne UNIQUEMENT des noms d'entreprises (ex: "Airbus", "BNP Paribas", "NASA")
- INTERDIT : titres de case studies, descriptions longues
- INTERDIT : boutons UI ("Play video", "Pause", "Watch now")
- INTERDIT : hash ou codes techniques
- INTERDIT : phrases descriptives - garde seulement le nom
- Maximum 3 mots par nom de client
- Omets si absent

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
  "country"       : "France",
  "region"        : "Europe | MENA | ...",
  "services"      : ["Service 1"],
  "technologies"  : ["Tech 1"],
  "clients"       : ["Client 1"],
  "partners"      : ["Partenaire 1"],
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
_NOT_TECH = re.compile(
    r'\b(?:bachelor|master|MBA|ingénieur|formation|programme|'
    r'english|alternance|'
    r'admission|étudiant|'
    r'numériques?|innovante|bancaire|'
    r'next steps|discovery session|implementation handover)\b',
    re.IGNORECASE
)
    


def _clean_result(result: dict) -> dict:
    if not result:
        return {}
    # FORCE : pas de team_members extrait par LLM (trop d'hallucinations)
    result.pop("team_members", None)
    # Rejette company_name trop générique ou halluciné
    name = result.get("company_name")
    if name and isinstance(name, str):
        _GENERIC_NAMES = re.compile(
            r'^(?:AI[- ]Augmented(?:[- ]Company)?|Digital Company|Tech Company|'
            r'Software Company|IT Company|Innovation|Group|Company|'
            r'The Company|Our Company|Your Company)$',
            re.IGNORECASE     
        )
        if _GENERIC_NAMES.match(name.strip()) or len(name) > 60:
            result.pop("company_name", None)
    for key in list(result.keys()):
        if key not in _ALLOWED_KEYS:
            del result[key]
            continue

    for key in list(result.keys()):
        if _is_null_value(result[key]):
            del result[key]

    for field in ["services", "clients", "customers", "partners", "technologies"]:
        raw = result.get(field)
        if not isinstance(raw, list):
            continue                          # pas une liste → on ne touche pas
        cleaned = [
            s.strip() for s in raw
            if isinstance(s, str)
            and len(s.strip()) > 2
            and not _NULL_PHRASES.match(s.strip())
            and not _is_noise_item(s.strip())
        ]
        if cleaned:
            result[field] = cleaned
            logger.debug(f"  [clean_result] '{field}' → {len(cleaned)} items gardés")
        else:
            del result[field]
            logger.debug(f"  [clean_result] '{field}' supprimé — valeurs rejetées : {raw}")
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
            current_year=2026
            if 1900 <= year <= current_year - 1: #jamais l'année courante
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
    # Rejeter company_size aberrants (<5 = halluciné pour B2B)
    cs = result.get("company_size")
    if cs:
        cs_str = str(cs).strip()
        # Extraire le premier nombre
        import re as _re
        m = _re.match(r'(\d+)', cs_str)
        if m:
            num = int(m.group(1))
            if num < 5:  # B2B avec <5 employés = probablement halluciné
                result.pop("company_size", None)
    # Filtre universel clients
    clients = result.get("clients")
    if clients and isinstance(clients, list):
        _HEX_HASH   = re.compile(r"^[0-9a-f]{10,}$", re.IGNORECASE)
        _CASE_STUDY = re.compile(r"[:—–]")
        _UI_BUTTON  = re.compile(
            r"^(?:pause|play|stop|next|prev|previous|close|open|"
            r"watch|view|click|see|read|download|get|try|start|"
            r"video|audio|image|photo|slide)\b", re.IGNORECASE
        )
        _DESCRIPTION = re.compile(
            r"\b(?:powered by|driving|reseller of|enabling|helping|"
            r"provides?|delivers?|offering|solution for|platform for)\b",
            re.IGNORECASE
        )
        _GENERIC = {"teamwork","team","office","group","company",
                    "nyc office","team building","beach","people"}
        clean_clients = []
        for c in clients:
            if not isinstance(c, str):
                continue
            c = c.strip()
            if _HEX_HASH.match(c):
                continue
            if _CASE_STUDY.search(c):
                c = re.split(r"[:—–]", c)[0].strip()
                if len(c) < 3:
                    continue
            if _UI_BUTTON.match(c):
                continue
            if _DESCRIPTION.search(c):
                continue
            if len(c) > 50:
                continue
            if c.lower() in _GENERIC:
                continue
            clean_clients.append(c)
        result["clients"] = clean_clients if clean_clients else None

    # Filtre universel services
    services = result.get("services")
    if services and isinstance(services, list):
        _SLOGAN = re.compile(
            r"^(?:future[- ]proof|people[- ]first|customer[- ]centric|"
            r"end[- ]to[- ]end|best[- ]in[- ]class|world[- ]class|"
            r"cutting[- ]edge|state[- ]of[- ]the[- ]art)",
            re.IGNORECASE
        )
        clean_services = []
        for s in services:
            if not isinstance(s, str):
                continue
            s = s.strip()
            if s.endswith(".") and len(s) > 40:
                continue
            if _SLOGAN.match(s):
                continue
            if len(s) > 70:
                continue
            clean_services.append(s)
        result["services"] = clean_services if clean_services else None

    # Rejeter technologies qui sont des phrases (>30 chars = pas une tech)
    techs = result.get("technologies")
    if techs and isinstance(techs, list):
        clean_techs = [
            t for t in techs 
            if isinstance(t, str) 
            and len(t) <= 40
            and not _NOT_TECH.search(t)
            and not any(w in t.lower() for w in ['agréée', 'cutting-edge', 'qui peut', 'comment', 'notre plateforme'])
        ]
        result["technologies"] = clean_techs if clean_techs else None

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
    logger.debug(f"  [LLM input] page={page_name} contenu ({len(content)} chars): {content[:500]}")
    result = _call_ollama(prompt)
    logger.info(f"  [LLM raw output] page={page_name}: {str(result)[:400]}")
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