"""
extraction/clean_internals.py — Nettoyage du markdown scrappé
"""

import re
from urllib.parse import urlparse
import json
import logging
from pathlib import Path

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("clean_internals.log", encoding="utf-8")
    ]
)

OUTPUT_JSON = "test_output_v3.json"

# Lignes à ignorer (bruit nav/CTA)
NOISE_LINES = re.compile(
    r'^(?:read more|contactdemo|contact demo|contact|demo|learn more|watch|subscribe|view blogs?|'
    r'view analyst reports?|no news available|explore vision|schedule demo|'
    r'vision journey|see what we deliver|view all stories)[\s▶]*$',
    re.IGNORECASE
)

# Cookie banners — patterns étendus pour welcome + pages internes
_COOKIE_PATTERNS = [
    # Limite à 2000 chars max — évite d'effacer tout le document
    (r'(?:Customise|Customize)\s+(?:Reject All\s+)?Accept All.{0,2000}?(?=Skip to content|##\s|\n\n\n)',
     re.IGNORECASE | re.DOTALL),
    (r'(?:NecessaryAlways Active|Functional\s+Analytics|Performance\s+Advertisement|Cookie\s+Settings).{0,1000}?(?=\n\n|\Z)',
     re.IGNORECASE | re.DOTALL),
    (r'(?:Accept All|Reject All|Cookie Policy|Manage (?:Cookies|Preferences))[^\n]*(?:Accept All|Reject All|Save Preferences)[^\n]*\n?',
     re.IGNORECASE),
    (r'(?:Strictly Necessary|Targeting|Performance) Cookies.{0,1000}?(?=\n\n|\Z)',
     re.IGNORECASE | re.DOTALL),
]

# Sections de navigation à ignorer dans l'extraction de services
_NAV_SECTIONS = re.compile(
    r'^(?:SERVICES|VISION|EXPERIENCE|COMPANY|CONTACT|ABOUT|'
    r'PARTNERS|INDUSTRIES|CUSTOMERS|RESOURCES|NEWS|BLOG|'
    r'Certifications?\s*&?\s*Awards?|Awards?\s*&?\s*Certifications?|'
    r'Our\s+Clients?|Our\s+Partners?|Trusted\s+by)$',
    re.IGNORECASE
)

# Sections à exclure de l'extraction de services (contenu non-service)
_EXCLUDE_SERVICE_SECTIONS = re.compile(
    r'(?:certification|award|prix|prize|trophy|label|accréditation|'
    r'valeo|kaizen|oscar|best quality|supplier)',
    re.IGNORECASE
)


def _remove_cookie_banners(md: str) -> str:
    """Supprime les banners cookies — appliqué uniquement sur le début du doc."""
    header = md[:3000]
    rest   = md[3000:]
    for pattern, flags in _COOKIE_PATTERNS:
        safe_flags = flags & ~re.DOTALL
        header = re.sub(pattern, '', header, flags=safe_flags)
    return (header + rest).strip()


# ── Extraction AVANT nettoyage ─────────────────────────────────────────────────

def extract_partners_from_images(raw_md: str) -> list:
    """
    Extrait les partenaires depuis les balises img AVANT clean_markdown().
    Pattern : ![nom](url/partners/nom.svg) ou [![nom](url/partners/nom.svg)](url)
    """
    found, seen = [], set()

    for pattern in [
        r'\[!\[([^\]]+)\]\([^)]+/partners/[^)]+\)\]\([^)]+\)',  # images liées
        r'!\[([^\]]+)\]\([^)]+/partners/[^)]+\)',                 # images simples
    ]:
        for m in re.finditer(pattern, raw_md, re.IGNORECASE):
            name = m.group(1).strip()
            if name and name.lower() not in seen and len(name) > 1:
                found.append(name)
                seen.add(name.lower())

    return found


def extract_clients_from_images(raw_md: str) -> list:
    """
    Extrait les clients depuis les balises img AVANT clean_markdown().
    Pattern : ![Nom Client](url/Customers/nom.svg)
    """
    found, seen = [], set()
    _NOISE = re.compile(
        r'^(?:logo|icon|image|img|banner|photo|decorative|media wall|'
        r'placeholder|background|pattern|shape|illustration|'
        r'web\s+(?:black|noir|blanc|rouge|bleu|\w+)|'
        r'noir\s+|black\s+|blanc\s+|'
        r'caroussel|carousel|slider|pastille|badge|tag|label|'
        r'la\s+french\s+tech|french\s+tech|'
        r'france\s+digitale|france\s+num|'
        r'scalapay|backmarket|kalios|capsens|luko|ruche|poiscaille|'
        r'web\s+noir|web\s+black|weba|webb)',
        re.IGNORECASE
    )

    for m in re.finditer(
        r'!\[([^\]]+)\]\([^)]+/(?:[Cc]ustomers?|[Cc]lients?|[Rr]eferences?)/[^)]+\)',
        raw_md, re.IGNORECASE
    ):
        name = m.group(1).strip()
        if name and name.lower() not in seen and len(name) > 2 and not _NOISE.match(name):
            found.append(name)
            seen.add(name.lower())

    return found


def extract_services_from_page(page_md: str) -> list:
    """
    Extrait les vrais services depuis la page /services.

    Cherche dans cet ordre de priorité :
    1. Titres ### (H3) — structure standard Confoline, BIAT...
    2. Titres #### dans des liens [Nom](url) — structure OneTech, Airbus...
    3. Exclut toujours : sections de nav, awards/certifications, titres trop longs
    """
    _JUNK_SERVICE = re.compile(
        r'^(?:'
        # Préfixes numérotés (étapes, steps)
        r'\d+[\.\)]\s+|Step\s+\d+|'
        # Slogans commençant par verbes d'action
        r'Access\s+to|Tailored|Maximise|Maximize|Our\s+(?:AI|team|experts|story|vision)|'
        r'Build\s+with|Work\s+with|Go\s+faster|Be\s+the|Here\s+to|Ready\s+to|'
        r'Why\s+|How\s+|What\s+|Let[\u2019\']?s|Get\s+in|Talk\s+to|'
        r'Transform|Empower|Accelerate|Leverage|Navigate|Streamline|Unlock|'
        # Nav et CTA FR
        r'Nos\s+|Inscrivez|Suivez|Rejoignez|Contactez|D[eé]couvrez|'
        r'Welcome|Bienvenue|Follow|Subscribe|Newsletter|'
        r'Accueil|Home|Menu|Navigation|Lire\s+la\s+suite|'
        r'En\s+savoir|Voir\s+(?:plus|tous|toutes)|'
        r'Tous\s+(?:nos|les)|Toutes\s+(?:nos|les)|'
        # Contenu marketing éditorial
        r'Frequently|Join\s+the|By\s+embracing|Do\s+these|'
        r'AI\s+Challenges|AI\s+Consulting|'
        r'Featured\s+insights|'
        # Markdown garbage
        r'\*\*|#|\[\s*[A-Z]{2,3}\s*:|Email\s+:|'
        # Titres qui FINISSENT par du marketing
        r'.*(?:featured insights|trust\.?|sound familiar)$|'
        # Trop long (>60 chars = pas un service mais une phrase)
        r'.{60,}'
        r')',
        re.IGNORECASE
    )
    
    services, seen = [], set()

    # ── Source 1 : Titres H3 ### ───────────────────────────────────────────────
    # Exclure le bloc awards/certifications
    # Stratégie : arrêter à "## Certifications" ou "## Awards"
    content = page_md
    cert_match = re.search(
        r'\n##\s+(?:Certifications?|Awards?|Prix|Labels?)',
        page_md, re.IGNORECASE
    )
    if cert_match:
        content = page_md[:cert_match.start()]

    for m in re.finditer(r'^###\s+(.+)$', content, re.MULTILINE):
        name = m.group(1).strip()
        if _NAV_SECTIONS.match(name):
            continue
        if _JUNK_SERVICE.match(name):
            continue
        if _EXCLUDE_SERVICE_SECTIONS.search(name):
            continue
        if len(name) > 80:
            continue
        key = name.lower()
        if key not in seen:
            seen.add(key)
            services.append(name)

    # ── Source 2 : Titres #### dans des liens #### [Nom ![](img)](url) ────────
    # Utilisé par OneTech, Airbus et les sites avec galeries de services
    if not services:
        for m in re.finditer(
            r'^####\s+\[([^\]!][^\]]{2,60}?)(?:\s*!\[[^\]]*\])?\]\(',
            page_md, re.MULTILINE
        ):
            name = m.group(1).strip()
            # Nettoyer les caractères unicode invisibles (ex: \u200b)
            name = re.sub(r'[\u200b\u200c\u200d\ufeff]', '', name).strip()
            if _NAV_SECTIONS.match(name):
                continue
            if _JUNK_SERVICE.match(name):
                continue

            if _EXCLUDE_SERVICE_SECTIONS.search(name):
                continue
            if len(name) < 3 or len(name) > 80:
                continue
            key = name.lower()
            if key not in seen:
                seen.add(key)
                services.append(name)

    # ── Source 3 : Titres H2 ## (fallback si rien trouvé) ─────────────────────
    if not services:
        for m in re.finditer(r'^##\s+(.+)$', content, re.MULTILINE):
            name = m.group(1).strip()
            if _NAV_SECTIONS.match(name):
                continue
            if _JUNK_SERVICE.match(name):
                continue

            if _EXCLUDE_SERVICE_SECTIONS.search(name):
                continue
            if re.match(r'^[A-Z\s]+$', name):  # tout en majuscules = nav
                continue
            if len(name) < 3 or len(name) > 80:
                continue
            key = name.lower()
            if key not in seen:
                seen.add(key)
                services.append(name)

    return services


def extract_company_info_from_page(page_md: str) -> dict:
    """
    Extrait founded_year et company_size depuis la page /company ou /about.
    """
    info = {}

    # founded_year
    m = re.search(
        r'(?:founded(?:\s+in)?|created(?:\s+in)?|established(?:\s+in)?'
        r'|launched(?:\s+in)?|since)\s+(\d{4})',
        page_md, re.IGNORECASE
    )
    if m:
        year = int(m.group(1))
        if 1900 <= year <= 2030:
            info['founded_year'] = year

    # company_size — filtre "0 Team" qui est un placeholder vide
    m = re.search(
        r'(\d[\d,]*\+?)\s*\n?\s*(?:Team Members?|Employees?|Collaborators?|Staff|People)',
        page_md, re.IGNORECASE
    )
    if m:
        size = m.group(1).replace(',', '').strip()
        # Rejeter "0" qui est un placeholder vide sur certains sites
        if size != '0' and size != '00':
            info['company_size'] = size

    return info


def extract_clients_from_page(page_md: str) -> list:
    
    """
    Extrait les clients depuis la page /customers.
    RESTRICTIF : ne prend QUE les clients depuis les balises img (logos/Customers/)
    OU depuis des patterns explicites de testimonial.
    Le texte brut génère trop de bruit (nav, cookies, form labels) — on l'ignore.
    """
    clients, seen = [], set()

    # Méthode 1 : images (avant nettoyage) — sûr
    for c in extract_clients_from_images(page_md):
        key = c.lower()
        if key not in seen:
            clients.append(c)
            seen.add(key)

    # Méthode 2 : patterns "Client: Nom Company" ou "— CEO, CompanyName"
    # Testimonials : "Program Director, BU Europe at Husqvarna Group"
    for m in re.finditer(
        r'(?:at|chez|from|de)\s+([A-Z][A-Za-z0-9&\-\s]{2,40}(?:Group|SA|SAS|Inc|Ltd|GmbH|Corp|Company|Bank|Telecom)?)\s*[\n\.]',
        page_md
    ):
        name = m.group(1).strip()
        if len(name) < 3 or len(name) > 50:
            continue
        # Éviter les mots communs qui commencent par majuscule
        if re.match(r'^(The|Our|Their|This|That|These|Those|A|An|In|For|With|By)\b', name):
            continue
        key = name.lower()
        if key not in seen:
            clients.append(name)
            seen.add(key)
# Rejeter les faux clients (services, slogans)
    _FAKE_CLIENT = re.compile(
        r'^(?:WEB\s+(?:Black|Noir|Blanc|Rouge|Bleu|\w+)|'
        r'WEB$|caroussel|carousel|Pastille|Badge|Slider|'
        r'La\s+French\s+Tech|France\s+Digitale|France\s+Num|'
        r'Maintenance|Firewall|Clients?\s+Satisfait|Customer[s]?\s+Satisfied|'
        r'Our\s+Customer|Nos\s+Client|Expertise|Security|S[eé]curit[eé]|'
        r'Cloud|Data|Server|Service|Solution|Support|Audit|Test|'
        r'Development|Formation|Training|Marketing|ERP|Wifi|Wi-Fi|'
        r'DevOps|DevSec|Kubernetes|Container|Virtual|Backup|'
        r'Website|Site|Application|Mobile|Web|Email|H[eé]bergement|'
        r'Installation|Configuration|Mise\s+en)',
        re.IGNORECASE
    )
    clients = [c for c in clients if not _FAKE_CLIENT.match(c)]    
    return clients
    

def clean_markdown(md: str) -> str:
    """Nettoyage complet du markdown brut."""

    # -1. Séquences de lettres espacées (artifact SVG/font)
    md = re.sub(r'\b(?:[A-Za-z] ){4,}[A-Za-z]\b', ' ', md)
    md = re.sub(r'[ \t]+', ' ', md)

    # 0. Cookie banners
    md = _remove_cookie_banners(md)

    # 1. Header section scrapper2 (## SERVICES, ## ABOUT...)
    md = re.sub(r'^##\s+[A-Z]+\s*\n', '', md, flags=re.MULTILINE)

    # 2. Images liées [![alt](img)](url)
    md = re.sub(r'\[!\[[^\]]*\]\([^\)]+\)\]\([^\)]+\)', '', md)

    # 3. Images simples ![alt](url)
    md = re.sub(r'!\[[^\]]*\]\([^\)]+\)', '', md)

    # 4. Liens vides [](url)
    md = re.sub(r'\[\]\([^\)]+\)', '', md)

    # 5. Liens markdown → texte pur
    md = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', md)

    # 6. URLs nues
    md = re.sub(r'^\s*https?://\S+\s*$', '', md, flags=re.MULTILINE)

    # 7. Footer nav bloc
    md = re.sub(
        r'###\s+(?:SERVICES|VISION|EXPERIENCE|COMPANY|CONTACT|ABOUT|'
        r'PARTNERS|INDUSTRIES|CUSTOMERS|RESOURCES)[^\n]*\n?',
        '', md, flags=re.IGNORECASE      
    )

    # 8. Lignes footer légal
    lines = md.split('\n')
    lines = [l for l in lines if not re.search(
        r'confidentiality|all rights reserved|©|\bprivacy policy\b|\bcookie policy\b'
        r'|\bterms of use\b|\bterms and conditions\b|\bterms of service\b',
        l, re.IGNORECASE
    )]

    # 9. Lignes nav répétitives
    NAV = re.compile(
        r'^(?:\s*(?:Services|Industries|Customers|Partners|Company|Vision Journey)\s*[>\|]?\s*)+$',
        re.IGNORECASE
    )
    lines = [l for l in lines if not NAV.match(l.strip())]
    md = '\n'.join(lines)

    # 10. Bloc nav "Skip to content" (Devoteam-style)
    if re.search(r'skip to content', md[:300], re.IGNORECASE):
        for marker in ['Search Search\n', 'Search\nSearch\n', 'Search Search ']:
            idx = md.rfind(marker)
            if idx > 200:
                after = md[idx + len(marker):].strip()
                if len(after) > 150:
                    md = after
                    break

    # 11. Blocs nav bullet répétitifs
    NAV_BULLET = re.compile(
        r'^(?:\*\s+[A-Za-z][A-Za-z\s\(\)\-&/]{1,40}\s*){5,}$',
        re.IGNORECASE
    )
    lines = md.split('\n')
    lines = [l for l in lines if not NAV_BULLET.match(l.strip())]
    md = '\n'.join(lines)

    # 12. Espaces
    md = re.sub(r'[ \t]+', ' ', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    return md.strip()


def extract_paragraphs(clean_md: str) -> list:
    clean_md = re.sub(r'(\d+\+?)\s*\n\s*([A-Za-z][^\n]{2,40})', r'\1 \2', clean_md)
    blocks = re.split(r'\n\n+|\n(?=#{3,4}\s)', clean_md)
    paragraphs = []
    for block in blocks:
        block = block.strip()
        block = re.sub(r'^#{1,4}\s+', '', block, flags=re.MULTILINE)
        block = re.sub(r'^\s*\*\s*\*\s*\*\s*$', '', block, flags=re.MULTILINE)
        lines = [l.strip() for l in block.split('\n') if l.strip()]
        lines = [l for l in lines if not NOISE_LINES.match(l)]
        block = ' '.join(lines)
        if len(block) >= 5:
            paragraphs.append(block)
    return paragraphs


def extract_clean_text(clean_md: str) -> str:
    clean_md = re.sub(r'(\d+\+?)\s*\n\s*([A-Za-z][^\n]{2,40})', r'\1 \2', clean_md)
    text = re.sub(r'^#{1,4}\s+', '', clean_md, flags=re.MULTILINE)
    text = re.sub(r'[\*\_`]', '', text)
    lines = [l for l in text.split('\n') if l.strip() and not NOISE_LINES.match(l.strip())]
    text = ' '.join(lines)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()


def process_secondary_pages(company: dict) -> dict:
    secondary_pages = company.get("secondary_pages", {})
    if not secondary_pages:
        return company
    secondary_data = {}
    for page_name, markdown in secondary_pages.items():
        if markdown == "failed" or not markdown:
            secondary_data[page_name] = "failed"
            continue
        clean_md = clean_markdown(markdown)
        if len(clean_md.strip()) < 50:
            secondary_data[page_name] = "failed"
            continue
        secondary_data[page_name] = {
            "clean_text": extract_clean_text(clean_md),
            "paragraphs": extract_paragraphs(clean_md),
        }
        logging.info(f"  ✅ [{page_name}] {len(secondary_data[page_name]['paragraphs'])} paragraphes")
    company["secondary_data"] = secondary_data
    return company

def extract_company_name_deterministic(raw_md: str, website_url: str = "") -> str | None:
    _GENERIC_H1 = re.compile(
        r'^(welcome|home|about|services|solutions|contact|'
        r'transform|we build|we help|our|the|a |an )',
        re.IGNORECASE
    )

    # 1. Domaine URL — le plus fiable
    if website_url:
        from urllib.parse import urlparse
        domain = urlparse(website_url).netloc or website_url
        domain = domain.replace("www.", "").split(".")[0]
        if len(domain) >= 3:
            return domain.capitalize()

    # 2. H1 — seulement si pas tout en majuscules (slogan)
    m = re.search(r'^#\s+([A-Z][^\n,\.]{2,40})', raw_md, re.MULTILINE)
    if m:
        candidate = m.group(1).strip()
        if not _GENERIC_H1.match(candidate) and not candidate.isupper():
            return candidate.split(',')[0].strip()

    # 3. Footer copyright
    m = re.search(
        r'(?:©|\(c\)|copyright)?\s*(?:20\d{2})\s+([A-Za-z][A-Za-z0-9\s\-]{1,30})\.',
        raw_md, re.IGNORECASE
    )
    if m:
        candidate = m.group(1).strip()
        if len(candidate) >= 3:
            return candidate.title()

    return None



def main():
    input_path = Path(input("📂 Chemin du fichier JSON (v2) : ").strip())
    if not input_path.exists():
        print(f"❌ Fichier introuvable : {input_path}")
        return
    with open(input_path, "r", encoding="utf-8") as f:
        dataset = json.load(f)
    if isinstance(dataset, dict):
        dataset = [dataset]
    enriched = [process_secondary_pages(c) for c in dataset]
    output_path = input_path.parent / OUTPUT_JSON
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(enriched, f, indent=4, ensure_ascii=False)
    print(f"✅ Sauvegardé : {output_path}")

if __name__ == "__main__":
    main()