"""
extraction/nlp_enricher.py — Phase NLP (spaCy + regex)
=======================================================
Enrichit le dict entreprise avec les insights extraits par NLP.
Lit depuis secondary_pages (markdown brut) — nettoyage en ligne.

Champs remplis si null :
  team_members   — dirigeants détectés (PERSON + titre)
  founded_year   — année de fondation
  company_size   — effectif
  technologies   — frameworks, certifications
  clients        — organisations tierces (ORG spaCy)
  phone          — depuis page contact
  email          — depuis page contact
  address        — depuis page contact
  country/region — depuis contenu texte

Utilise schema.merge_into() → jamais d'écrasement des valeurs LLM.
"""

import re
import logging

from extraction.clean_internals import clean_markdown, extract_clean_text
from extraction.schema import merge_into, get_region

logger = logging.getLogger(__name__)


# ── Chargement spaCy ───────────────────────────────────────────────────────────

try:
    import spacy
    _nlp_en = _nlp_fr = None

    for model in ("en_core_web_lg", "en_core_web_md", "en_core_web_sm"):
        try:
            _nlp_en = spacy.load(model)
            logger.info(f"  spaCy EN : {model}")
            break
        except OSError:
            continue

    try:
        _nlp_fr = spacy.load("fr_core_news_lg")
        logger.info("  spaCy FR : fr_core_news_lg")
    except OSError:
        pass

except ImportError:
    _nlp_en = _nlp_fr = None
    logger.warning("spaCy non installé — pip install spacy && python -m spacy download en_core_web_lg")


# ── Patterns regex ─────────────────────────────────────────────────────────────

_FOUNDED_PAT = re.compile(
    r'(?:founded|established|created|launched|incorporated|since|depuis)\s*(?:in\s+)?(\b(?:19|20)\d{2}\b)',
    re.IGNORECASE
)

_EMPLOYEES_PAT = re.compile(
    r'(\d[\d,]*\+?)\s*(?:employees?|collaborators?|team\s+members?|salariés?|staff)'
    r'(?!\s+percentage)',
    re.IGNORECASE
)

_REVENUE_PAT = re.compile(
    r"(?:revenue|turnover|chiffre\s+d['\u2019]affaires?)\s*[:\s]*"
    r'([€$£]?\s*\d[\d\s,\.]*\s*(?:M|B|K|million|billion|milliard)?[€$£]?)',
    re.IGNORECASE
)

_CERT_PAT = re.compile(
    r'\b(ISO[/\s-]?\d{5}(?::\d{4})?'
    r'|SOC\s*[12](?:\s+Type\s+[IVX1-9]+)?'
    r'|PCI[- ]DSS'
    r'|GDPR\s*[Cc]ompliant'
    r'|ISO\s*27\d{3}(?::\d{4})?)\b',
    re.IGNORECASE
)

_TECH_KEYWORDS = [
    "SaaS", "PaaS", "IaaS", "API", "REST", "microservices",
    "Kubernetes", "Docker", "DevOps", "cloud", "low-code", "no-code",
    "AI", "machine learning", "deep learning", "NLP", "AIOps",
    "blockchain", "PostgreSQL", "SWIFT", "EMIR", "MiFID",
    "Azure", "AWS", "GCP", "Google Cloud", "Salesforce",
    "SAP", "ServiceNow", "Splunk", "Terraform", "Ansible",
]

_TITLE_PAT = re.compile(
    r'\b(CEO|CTO|CFO|COO|CMO|CSO|CIO|CISO|CPO|CRO'
    r'|Chairman|President|Vice[- ]President|VP'
    r'|Managing\s+Director|Executive\s+Director|General\s+Manager'
    r'|Head\s+of\s+\w+(?:\s+\w+)?'
    r'|Director(?:\s+(?:General|of\s+\w+(?:\s+\w+)?))?'
    r'|Directeur(?:\s+Général)?|Président(?:\s+Directeur\s+Général)?|PDG|DG)\b',
    re.IGNORECASE
)

_PHONE_PAT = re.compile(
    r'(?:Phone|Tel|Téléphone)\s*[:\s]*(\+[\d\s\-\.\(\)]{7,25}\d)',
    re.IGNORECASE
)

_ADDR_PAT = re.compile(
    r'(\d[\d\-]*\s+(?:rue|avenue|ave|blvd|boulevard|street|road|lane|'
    r'place|chemin|allée|voie)[^\n,]{3,60}(?:[,\n][^\n]{3,60})?)',
    re.IGNORECASE
)

_ORG_NOISE = re.compile(
    r'\b(optimization|collateral|servicing|read\s+more|award|whitepaper'
    r'|playbook|e-?book|brochure|AI-Driven|cloud-native|end-to-end'
    r'|consulting\s+group|digital\s+transformation)\b',
    re.IGNORECASE
)

_DOC_START = re.compile(
    r'^(?:Whitepaper|Report|Playbook|Guide|Study|Case\s*Study|Blog|News'
    r'|Press|Brochure|Strategy|Article)',
    re.IGNORECASE
)

_SOCIAL_ORGS = {"linkedin", "twitter", "youtube", "facebook", "instagram",
                "wikipedia", "github", "google", "microsoft", "apple"}

_NAV_LANGUAGES = re.compile(
    r'^(?:English|French|German|Dutch|Spanish|Portuguese|Norwegian|Danish'
    r'|Swedish|Serbian|Slovak|Arabic|Turkish|Italian|Polish)\s+\w',
    re.IGNORECASE
)


# ── Collecte des textes ────────────────────────────────────────────────────────

def _collect_texts(company: dict) -> dict:
    """
    Stratégie B : lit depuis les fichiers .md sur disque.
    company doit contenir 'md_paths' : list[Path]
    """
    from pathlib import Path

    texts = {}
    md_paths = company.get("md_paths") or []

    for md_path in md_paths:
        try:
            raw = Path(md_path).read_text(encoding="utf-8")
            cleaned = clean_markdown(raw)
            if len(cleaned.strip()) < 50:
                continue
            # Déduire le label depuis le nom de fichier
            stem = Path(md_path).stem  # ex: www_vermeg_com_about
            parts = stem.split("_")
            label = parts[-1] if len(parts) > 3 else "welcome"
            texts[label] = extract_clean_text(cleaned)
        except Exception:
            continue

    return texts


# ── NER spaCy ─────────────────────────────────────────────────────────────────

def _run_ner(texts: dict) -> tuple[list, list, list]:
    """Lance spaCy NER. Retourne (persons, orgs, geos)."""
    if _nlp_en is None:
        return [], [], []

    persons, orgs, geos = [], [], []
    priority = ["leadership", "team", "about", "welcome", "clients", "contact"]

    for page in priority + [p for p in texts if p not in priority]:
        text = texts.get(page, "")
        if not text:
            continue

        fr_markers = len(re.findall(r'\b(?:nous|notre|les|des|est|son|sur|avec|pour)\b', text, re.I))
        en_markers = len(re.findall(r'\b(?:the|our|we|is|are|with|for|and|of)\b', text, re.I))
        nlp = (_nlp_fr if _nlp_fr and fr_markers > en_markers else _nlp_en)
        if nlp is None:
            continue

        doc = nlp(text[:50_000])
        for ent in doc.ents:
            val = ent.text.strip()
            if not val or len(val) < 2:
                continue
            ctx_start = max(0, ent.start_char - 80)
            ctx_end   = min(len(text), ent.end_char + 80)
            ctx       = text[ctx_start:ctx_end].replace("\n", " ")

            if ent.label_ == "PERSON" and len(val) > 4:
                persons.append({"name": val, "context": ctx, "page": page})
            elif ent.label_ == "ORG" and len(val) > 2:
                orgs.append({"name": val, "context": ctx, "page": page})
            elif ent.label_ in ("GPE", "LOC") and len(val) > 2:
                geos.append(val)

    return persons, orgs, geos


# ── Extracteurs regex ──────────────────────────────────────────────────────────

def _extract_team_members(persons: list, texts: dict) -> list | None:
    """Extrait les membres de l'équipe avec leur titre."""
    leaders = []
    seen    = set()
    _NOT_PERSON = {"LINKEDIN", "TWITTER", "YOUTUBE", "GOOGLE", "MICROSOFT",
                   "SWIFT", "ISO", "SOC", "API", "EMIR", "CSR"}

    # Méthode 1 : regex "Prénom NOM … LinkedIn" (pages structurées)
    for page in ["leadership", "team", "about"]:
        text = texts.get(page, "")
        if not text:
            continue
        for m in re.finditer(
            r'([A-Z][a-z]{1,20}\s+[A-Z]{2,15}(?:\s+[A-Z]{2,15})?)'
            r'\s+(.{2,60}?)\s*LinkedIn',
            text
        ):
            name  = m.group(1).strip()
            title = re.sub(r'\s+', ' ', m.group(2).strip().rstrip(' .,'))
            key   = name.upper()
            if re.match(r'^[A-Z][a-z]+\s+[A-Z]{2,}', title):
                continue
            if key not in seen and key not in _NOT_PERSON and len(name) > 5:
                leaders.append({"name": name, "title": title})
                seen.add(key)

    # Méthode 2 : regex NOM + titre-mot-clé
    for page in ["leadership", "team", "about", "welcome"]:
        text = texts.get(page, "")
        if not text:
            continue
        for m in re.finditer(
            r'([A-Z][a-z]{1,20}\s+[A-Z]{2,15}(?:\s+[A-Z]{2,15})?)'
            r'\s+(CEO|CTO|CFO|COO|CMO|CIO|CISO|Co-CEO|Chairman|President'
            r'|Director General|Managing Director|Executive Director'
            r'|VP\b|Vice.President)',
            text
        ):
            name  = m.group(1).strip()
            title = m.group(2).strip()
            key   = name.upper()
            if key not in seen and key not in _NOT_PERSON and len(name) > 5:
                leaders.append({"name": name, "title": title})
                seen.add(key)

    # Méthode 3 : spaCy PERSON + titre dans contexte
    for p in persons:
        if p.get("page") not in ("leadership", "team", "about"):
            continue
        name = p["name"]
        key  = name.upper()
        if key in _NOT_PERSON or len(name) < 6:
            continue
        if re.search(r'[&@#\d]', name):
            continue
        if key not in seen:
            tm = _TITLE_PAT.search(p["context"])
            if tm:
                leaders.append({"name": name, "title": tm.group(0).strip(" .,")})
                seen.add(key)

    return leaders if leaders else None


def _extract_founded_year(texts: dict) -> int | None:
    for page in ["about", "welcome"]:
        m = _FOUNDED_PAT.search(texts.get(page, ""))
        if m:
            return int(m.group(1))
    return None


def _extract_company_size(texts: dict) -> str | None:
    full = " ".join(texts.values())
    m = _EMPLOYEES_PAT.search(full)
    if m:
        return m.group(1).replace(",", "")
    return None


def _extract_technologies(texts: dict) -> list | None:
    full = " ".join(texts.values())
    found = [t for t in _TECH_KEYWORDS
             if re.search(r'\b' + re.escape(t) + r'\b', full, re.IGNORECASE)]
    # Ajouter les certifications dans technologies
    for m in _CERT_PAT.finditer(full):
        cert = re.sub(r'\s+', ' ', m.group(1).strip())
        if cert not in found and len(cert) <= 60:
            found.append(cert)
    return found if found else None


def _extract_from_contact(texts: dict) -> dict:
    """Extrait phone, email, address depuis la page contact."""
    result = {}
    contact_text = texts.get("contact", "")
    if not contact_text:
        return result

    # Phone
    m = _PHONE_PAT.search(contact_text)
    if m:
        result["phone"] = m.group(1).strip()

    # Email
    m = re.search(r'\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b', contact_text)
    if m:
        email = m.group(1)
        if not any(email.endswith(ext) for ext in ['.png', '.jpg', '.svg']):
            result["email"] = email

    # Address
    hq = re.search(
        r'Headquarters\s*\n?([\s\S]{5,300}?)(?:Phone|Tel|Contact|$)',
        contact_text, re.IGNORECASE
    )
    if hq:
        lines = [l.strip() for l in hq.group(1).split('\n') if l.strip()][:4]
        if lines:
            result["address"] = lines[0] if lines else None
    elif not result.get("address"):
        m = _ADDR_PAT.search(contact_text)
        if m:
            result["address"] = re.sub(r'\s+', ' ', m.group(1).strip())

    return result


def _extract_clients_from_orgs(orgs: list, company_name: str) -> list | None:
    """Extrait les organisations tierces pertinentes (clients potentiels)."""
    own = (company_name or "").lower()
    seen, result = set(), []

    for o in orgs:
        name = o["name"].strip()

        if len(name) < 4 or len(name) > 45:
            continue
        if not re.match(r'^[A-Z]', name):
            continue
        if len(name.split()) > 4:
            continue
        if own and own in name.lower():
            continue
        if name.lower() in _SOCIAL_ORGS:
            continue
        if _ORG_NOISE.search(name):
            continue
        if _DOC_START.match(name):
            continue
        if re.search(r'^\d', name):
            continue

        # Préférer les orgs mentionnées dans contexte client
        ctx = o.get("context", "")
        is_client_ctx = bool(re.search(
            r'(?:client|customer|reference|partner|trusted\s+by|serves?)',
            ctx, re.IGNORECASE
        ))

        key = name.upper()
        if key not in seen:
            seen.add(key)
            result.append((name, is_client_ctx))

    # Trier : contexte client en premier
    result.sort(key=lambda x: not x[1])
    return [name for name, _ in result[:20]] if result else None


# ── Fonction principale ────────────────────────────────────────────────────────

def enrich_with_nlp(company: dict) -> dict:
    """
    Enrichissement NLP — remplit les champs NULL restants.

    - Lit secondary_pages (markdown brut) + welcome_data
    - spaCy NER → team_members, clients
    - Regex → founded_year, company_size, technologies, phone, email, address

    Utilise schema.merge_into() : ne touche JAMAIS aux champs déjà remplis.
    """
    logger.info("  Phase NLP — Enrichissement spaCy + regex")

    texts = _collect_texts(company)
    if not texts:
        logger.warning("  Aucun texte disponible")
        return company

    logger.info(f"  Pages analysées : {list(texts.keys())}")

    # ── Fallback company_name depuis URL ──────────────────────────────────────
    if not company.get("company_name"):
        url = company.get("website_url", "")
        try:
            from urllib.parse import urlparse
            domain = urlparse(url).netloc.lower()
            domain = re.sub(r'^www\.', '', domain).split('.')[0]
            if len(domain) >= 2:
                company["company_name"] = domain.capitalize()
                logger.info(f"  [company_name] fallback URL → {company['company_name']}")
        except Exception:
            pass

    # ── NER spaCy ─────────────────────────────────────────────────────────────
    persons, orgs, geos = _run_ner(texts)
    logger.info(f"  NER → {len(persons)} personnes | {len(orgs)} orgs | {len(geos)} lieux")

    # ── Construire le dict d'enrichissement ───────────────────────────────────
    enrichment = {}

    # team_members
    if company.get("team_members") is None:
        leaders = _extract_team_members(persons, texts)
        if leaders:
            enrichment["team_members"] = leaders
            logger.info(f"  [team_members] {len(leaders)} → {[l['name'] for l in leaders[:3]]}")

    # founded_year
    if company.get("founded_year") is None:
        year = _extract_founded_year(texts)
        if year:
            enrichment["founded_year"] = year
            logger.info(f"  [founded_year] {year}")

    # company_size
    if company.get("company_size") is None:
        size = _extract_company_size(texts)
        if size:
            enrichment["company_size"] = size
            logger.info(f"  [company_size] {size}")

    # technologies
    if company.get("technologies") is None:
        techs = _extract_technologies(texts)
        if techs:
            enrichment["technologies"] = techs
            logger.info(f"  [technologies] {len(techs)} items")

    # phone / email / address depuis contact
    contact_data = _extract_from_contact(texts)
    for field in ["phone", "email", "address"]:
        if company.get(field) is None and contact_data.get(field):
            enrichment[field] = contact_data[field]
            logger.info(f"  [{field}] {contact_data[field]}")

    # clients depuis ORG spaCy (si clients null et pas de page clients scrapée)
    if company.get("clients") is None:
        clients = _extract_clients_from_orgs(orgs, company.get("company_name"))
        if clients:
            enrichment["clients"] = clients
            logger.info(f"  [clients] {len(clients)} organisations détectées")

    # country/region — système de priorité 4 niveaux
    if not company.get("country"):
        detected_country = None
        detected_region  = None

        # ── Niveau 1 : domaine .fr → France directement ──────────────────
        website = (company.get("website_url") or "").lower()
        import re as _re
        if _re.search(r'\.fr(/|$)', website):
            detected_country = "France"
            detected_region  = "Europe"
            logger.info(f"  [country/region] domaine .fr → France")

        # ── Niveau 2 : mentions explicites siège social dans les textes ──
        if not detected_country:
            hq_patterns = [
                r'(?:headquartered?|head\s*quarters?|siège\s*social|based)\s+(?:in|à|a|en)\s+([A-Z][a-zÀ-ÿ]+(?:\s+[A-Z][a-zÀ-ÿ]+)?)',
                r'(?:fondée?|créée?|founded|established)\s+(?:en|in|à|a)\s+(?:\d{4}\s+)?(?:à|in|en)?\s*([A-Z][a-zÀ-ÿ]+)',
                r'([A-Z][a-zÀ-ÿ]+)\s*(?:headquarters?|siège)',
            ]
            full_text = " ".join(texts.values())
            for pat in hq_patterns:
                m = _re.search(pat, full_text)
                if m:
                    candidate = m.group(1).strip()
                    region = get_region(candidate)
                    if region:
                        detected_country = candidate
                        detected_region  = region
                        logger.info(f"  [country/region] siège détecté: {candidate} → {region}")
                        break

        # ── Niveau 3 : code postal français dans adresse ─────────────────
        if not detected_country:
            address = company.get("address") or ""
            contact_text = texts.get("contact", "") + texts.get("about", "")
            all_addr = address + " " + contact_text
            if _re.search(r'\b(?:0[1-9]|[1-8]\d|9[0-5])\d{3}\b', all_addr):
                detected_country = "France"
                detected_region  = "Europe"
                logger.info(f"  [country/region] code postal FR détecté → France")

        # ── Niveau 4 : NER géographique (fallback) ───────────────────────
        if not detected_country and geos:
            from collections import Counter
            # Filtre : ignorer les pays trop génériques pour les entreprises FR
            _AMBIGUOUS = {"canada", "united states", "usa", "us", "uk",
                          "united kingdom", "luxembourg", "ireland",
                          "netherlands", "singapore"}
            # D'abord chercher France explicitement dans les geos
            for geo in geos:
                if geo.lower() in ("france", "paris", "lyon", "marseille",
                                   "bordeaux", "toulouse", "nantes", "lille"):
                    detected_country = geo if geo.lower() == "france" else "France"
                    detected_region  = "Europe"
                    logger.info(f"  [country/region] NER France trouvé: {geo}")
                    break
            # Sinon prendre le plus fréquent (non ambigu)
            if not detected_country:
                geo_counts = Counter(geos)
                for geo, _ in geo_counts.most_common(5):
                    if geo.lower() in _AMBIGUOUS:
                        continue
                    region = get_region(geo)
                    if region:
                        detected_country = geo
                        detected_region  = region
                        logger.info(f"  [country/region] NER fallback: {geo} → {region}")
                        break
            # Dernier recours : accepter même les ambigus
            if not detected_country:
                geo_counts = Counter(geos)
                for geo, _ in geo_counts.most_common(3):
                    region = get_region(geo)
                    if region:
                        detected_country = geo
                        detected_region  = region
                        logger.info(f"  [country/region] NER dernier recours: {geo} → {region}")
                        break

        if detected_country:
            enrichment["country"] = detected_country
            enrichment["region"]  = detected_region

    # ── Merge dans company ────────────────────────────────────────────────────
    merge_into(company, enrichment)
    logger.info(f"  NLP terminé — {len(enrichment)} champs enrichis")

    return company
