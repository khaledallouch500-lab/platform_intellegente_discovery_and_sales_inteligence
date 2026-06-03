import re

IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg', '.gif', '.webp', '.avif', '.pdf', '.ico']

CDN_DOMAINS = [
    'digitalassets.', 'assets.', 'images.', 'img.', 'static.',
    'cdn.', 'media.', 'cloudfront.', 'akamai.', 'cookielaw.',
    'scene7.', 'ctfassets.', 'wp-content', 'uploads.',
]

EXCLUDED_WEBSITE_DOMAINS = [
    'facebook.com', 'twitter.com', 'instagram.com', 'youtube.com',
    'linkedin.com', 'google.com', 'apple.com', 'play.google.com',
    'maps.google', 'goo.gl', 'bit.ly', 'tiktok.com', 'pinterest.com',
]

# Sous-domaines a exclure du website_url (correction #1)
EXCLUDED_SUBDOMAINS = [
    'newsroom.', 'legal.', 'app.', 'blog.', 'community.',
    'help.', 'support.', 'status.', 'developer.', 'developers.',
    'adroll.', 'ads.', 'tracking.', 'analytics.',
]


def _is_asset_url(url):
    url_lower = url.lower()
    if any(url_lower.endswith(ext) for ext in IMAGE_EXTENSIONS):
        return True
    try:
        domain = url_lower.split('/')[2]
        if any(cdn in domain for cdn in CDN_DOMAINS):
            return True
    except IndexError:
        pass
    return False


def _is_social_url(url):
    url_lower = url.lower()
    return any(d in url_lower for d in EXCLUDED_WEBSITE_DOMAINS)


def _is_subdomain_url(url):
    """Correction #1 — rejette les sous-domaines non pertinents."""
    url_lower = url.lower()
    return any(url_lower.startswith('https://' + s) or
               url_lower.startswith('http://' + s)
               for s in EXCLUDED_SUBDOMAINS)

def extract_email(md):
    if not md:
        return None
    idx = md.find('](mailto:')
    if idx > 0:
        start = md.rfind('[', 0, idx) + 1
        email = md[start:idx]
        if '@' in email:
            return email.strip()
    at = md.find('@')
    if at > 0:
        s = at - 1
        while s > 0 and md[s-1] not in ' \n\t<>()[]"\'':
            s -= 1
        e = at + 1
        while e < len(md) and md[e] not in ' \n\t<>()[]"\'':
            e += 1
        email = md[s:e]
        if '.' in email.split('@')[1]:
            return email.strip()
    return None

def extract_phone(md):
    if not md:
        return None
    md = md.replace('**', '').replace('*', '')
    m = re.search(r'\[([^\]]*\+[\d\s\-.\(\)]{6,20})\]\(tel:[^\)]+\)', md)
    if m:
        phone = m.group(1).strip()
        if 7 <= len(re.sub(r'\D', '', phone)) <= 15:
            return _clean_phone(phone)
    m = re.search(r'tel:(\+?[\d\s\-.\(\)]{7,20})', md)
    if m:
        phone = m.group(1).strip()
        if 7 <= len(re.sub(r'[^0-9]', '', phone)) <= 15:
            return _clean_phone(phone)
    m = re.search(r'(\+\d{1,3}[\s\-.]?\(?\d{1,4}\)?(?:[\s\.\-]\d{2,4}){1,6})', md)
    if m:
        phone = m.group(1).strip()
        if 7 <= len(re.sub(r'\D', '', phone)) <= 15:
            return _clean_phone(phone)
    m = re.search(r'(?:^|[\s>:\(])(0\d(?:[\s\-.]?\d{2}){4})(?:[\s<\).]|$)', md, re.MULTILINE)
    if m:
        phone = m.group(1).strip()
        if len(re.sub(r'\D', '', phone)) >= 9:
            return _clean_phone(phone)
    return None

def _clean_phone(phone):
    if not phone:
        return None
    phone = re.sub(r'^[^+0-9]*(?=[+0-9])', '', phone).strip()
    phone = re.sub(r'\*+', '', phone).strip()
    phone = phone.replace('(', '').replace(')', '')
    if re.match(r'^[+]', phone):
        phone = re.sub(r'\.(?=\d)', ' ', phone).strip()
    phone = re.sub(r'([+]\d{2,3})\s+0\s+([1-9])', lambda m: m.group(1)+' '+m.group(2), phone).strip()
    digits = re.sub(r'[^0-9]', '', phone)
    if digits in ('0123456789', '1234567890'):
        return None
    if len(set(digits)) == 1:
        return None
    if digits.count('0') > len(digits) * 0.6:
        return None
    if len(digits) < 7:
        return None
    if not phone.startswith('+'):
        if re.match(r'^33[1-9]\d{8}$', digits):
            phone = '+' + digits
        elif re.match(r'^1[2-9]\d{9}$', digits):
            phone = '+' + digits
        elif re.match(r'^216\d{8}$', digits):
            phone = '+' + digits
    return phone

def _is_fake_phone(phone: str) -> bool:
    digits = re.sub(r"[^0-9]", "", phone)
    if not digits:
        return True
    if len(set(digits)) == 1:
        return True
    if digits.count("0") > len(digits) * 0.6:
        return True
    return False




   


def extract_linkedin(md):
    match = re.search(r'https?://(?:www\.)?linkedin\.com/company/[^\s\)\"\,\]\s]+', md)
    if match:
        url = match.group(0).rstrip("/")
        # Prendre l'URL la plus courte (éviter /admin/feed/posts/)
        return url.split("/admin")[0].split("/feed")[0]
    return None


def extract_website_url(md, filename):
    """
    Correction #1 — priorite au domaine de l'URL d'entree (filename).
    Rejette les sous-domaines non pertinents (newsroom., legal., app., adroll...).
    """
    domain_hint = (
        filename
        .replace(".md", "")
        .replace("www_", "")
        .split("_")[0]
    )

    all_links = re.findall(r'\]\((https?://[^\)]+)\)', md)

    clean_links = [
        url for url in all_links
        if not _is_asset_url(url)
        and not _is_social_url(url)
        and not _is_subdomain_url(url)
    ]

    # Priorite 1 : URL qui contient le domain_hint
    for url in clean_links:
        if domain_hint.lower() in url.lower():
            return "/".join(url.split("/")[:3])

    bare_links = re.findall(r'https?://[a-zA-Z0-9.\-]+\.[a-z]{2,}(?:/[^\s\)\"\'<>]*)?', md)
    clean_bare = [
        url for url in bare_links
        if not _is_asset_url(url)
        and not _is_social_url(url)
        and not _is_subdomain_url(url)
    ]

    for url in clean_bare:
        if domain_hint.lower() in url.lower():
            return "/".join(url.split("/")[:3])

    if clean_links:
        return "/".join(clean_links[0].split("/")[:3])

    return None
def extract_logo(md):
    EXCLUDED_DOMAINS = [
        'cookielaw.org', 'onetrust.com', 'cdn.cookielaw', 'cdn.onetrust', 'static/powered_by','cookie-law-info', 'revisit',
    ]
    EXCLUDED_KEYWORDS = [
        'thumbnail', 'campaign', 'hero', 'banner', 'promo',
        'patient', 'people', 'employee', 'story', 'background',
        'movie', 'video', 'surf', 'sport', 'lifestyle', 'powered_by', 'static/ot_',
        # Logos clients/partenaires dans les carousels
        'clients', 'customers', 'partners', 'references',
'       allianz', 'bnp', 'hsbc', 'axa', 'generali',  # logos clients connus
    ]

    # Priorite 1 : logo lie a la homepage [![logo](img)](homepage)
    # img_domain == link_domain garantit que c est le vrai logo de la societe
    pat_linked = re.compile(
        r'!\[([^\]]*)\]\((https?://[^\)]+(?:logo|brand)[^\)]*)\)\]\((https?://[^\)]+)\)',
        re.IGNORECASE
    )
    for match in pat_linked.finditer(md):
        img_url  = match.group(2)
        link_url = match.group(3)
        img_lower = img_url.lower()
        if any(ex in img_lower for ex in EXCLUDED_DOMAINS):
            continue
        if any(kw in img_lower for kw in EXCLUDED_KEYWORDS):
            continue
        try:
            img_domain  = img_lower.split('/')[2].replace('www.', '').split('.')[0]
            link_domain = link_url.lower().split('/')[2].replace('www.', '').split('.')[0]
            if img_domain == link_domain:
                return img_url
        except IndexError:
            pass

    # Priorite 2 : premiere image logo dans les 2000 premiers caracteres
    # Priorité 2 : première image logo dans les 2000 premiers caractères
    # dont le domaine correspond au site
    pat_img = re.compile(r'!\[[^\]]*\]\((https?://[^\)]+)\)', re.IGNORECASE)
    for match in pat_img.finditer(md[:2000]):
        url = match.group(1)
        url_lower = url.lower()
        if any(ex in url_lower for ex in EXCLUDED_DOMAINS):
            continue
        if any(kw in url_lower for kw in EXCLUDED_KEYWORDS):
            continue
        # Vérifier que l'image vient du même domaine que le site
        try:
            img_domain = url_lower.split('/')[2]
            if 'wp-content' in url_lower or 'upload' in url_lower:
                # Accepter seulement si c'est le domaine principal
                site_keywords = ['proxym', 'vermeg', 'satoripop', 'onetech']
                if any(kw in img_domain for kw in site_keywords):
                    return url
        except:
            pass
            return url
def extract_address(md):
    """
    Extrait l'adresse physique depuis le markdown.
    Priorité : siège social explicite > adresse structurée > regex rue/avenue.
    Filtre le texte narratif (phrases > 80 chars sans numéro/ville).
    """
    # Supprime les balises HTML
    md_clean = re.sub(r'<[^>]+>', '', md)

    def _clean(raw):
        """Nettoie une adresse brute."""
        # Coupe au premier bruit (pipe, bullet, URL, tel:, parenthese+crochet)
        cut = re.search(r'(?:\s*[|*•]|\s{3,}|\]\(http|\]\(tel:|[)]\[)', raw)
        if cut:
            raw = raw[:cut.start()]
        # Supprime prefixe markdown lien restant : [ texte
        raw = re.sub(r'^\[', '', raw.strip())
        # Supprime les domaines web restants
        raw = re.sub(r'\S+[.](com|io|eu|fr|tn|net|org)\S*', '', raw, flags=re.IGNORECASE)
        # Supprime emails
        raw = re.sub(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}', '', raw)
        # Supprime "Adresse :" prefixe
        raw = re.sub(r'^(?:Adresse|Address)\s*:\s*', '', raw.strip(), flags=re.IGNORECASE)
        raw = re.sub(r'\s+,', ',', raw)
        raw = re.sub(r'\s+', ' ', raw).strip().rstrip(",.- ")
        # Rejette si hash pur (alphanumerique sans espace ni mot-cle rue)
        if re.match(r'^[A-Za-z0-9]{6,}$', raw):
            return None
        # Rejette si pas de lettre ou pas de chiffre
        if not re.search(r'[A-Za-z]', raw) or not re.search(r'[0-9]', raw):
            return None
        return raw if len(raw) > 8 else None

    def _is_narrative(text):
        """Retourne True si le texte ressemble a une phrase narrative plutot qu'une adresse."""
        if len(text) > 100:
            return True
        # Contient une URL ou email
        if re.search(r'https?://', text, re.IGNORECASE):
            return True
        if re.search(r'[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}', text):
            return True
        # Hash ou ID aleatoire (ex: nFvUCKh7wsQ)
        if re.search(r'[A-Za-z0-9]{10,}[)\]]', text):
            return True
        # Mots narratifs
        narrative_words = r'\b(?:partner|reseau|mondial|integrated|force|network|leading|global|trusted|solution|service|expert|conseil|digital|innovation|routeur|point.d|relation|tiktok|instagram|facebook|youtube)\b'
        if re.search(narrative_words, text, re.IGNORECASE):
            return True
        # Pas de chiffre
        if re.search(r'[+]?[0-9]{2,4}[\s\-][0-9]{2}[\s\-][0-9]{2}', text):
            return True
        if not re.search(r'\d', text):
            return True
        return False

    STREET_KW = r'\b(?:rue|avenue|ave|boulevard|blvd|street|road|st|drive|dr|lane|place|pl|way|chemin|allée|voie|impasse)\b'

    # ── Niveau 1 : siège social explicite ────────────────────────────────
    m = re.search(
        r'(?:Si[eè]ge(?:\s+[Ss]ocial)?|Adresse\s+Si[eè]ge|Headquarters?|Head\s+Office)[^\n]*\n([^\n]{10,120})',
        md_clean, re.IGNORECASE
    )
    if m:
        raw = m.group(1).strip()
        if not _is_narrative(raw):
            cleaned = _clean(raw)
            if cleaned:
                return cleaned

    # ── Niveau 2 : pattern tunisien (Av./Rue + ville TN) ─────────────────
    m = re.search(
        r'((?:Av\.|Avenue|Rue|Route|Imm\.)[^\n]{10,100}(?:Sfax|Tunis|Sousse|Bizerte|Nabeul)\s*\d{0,4})',
        md_clean, re.IGNORECASE
    )
    if m:
        raw = re.sub(r'\s*\]\(http[^)]*\)', '', m.group(0))
        raw = re.sub(r'\s*\[.*?\]\(.*?\)', '', raw)
        cleaned = _clean(raw)
        if cleaned:
            return cleaned

    # ── Niveau 3 : numéro + rue/avenue ───────────────────────────────────
    m = re.search(
        rf'(\d{{1,4}}[,\s]+{STREET_KW}[^\n]{{5,80}})',
        md_clean, re.IGNORECASE
    )
    if m:
        raw = m.group(1).replace("\n", ", ")
        if not _is_narrative(raw):
            cleaned = _clean(raw)
            if cleaned:
                return cleaned

    # ── Niveau 4 : code postal français + ville ───────────────────────────
    m = re.search(
        r'(\d{5}\s+(?:Paris|Lyon|Marseille|Toulouse|Bordeaux|Lille|Nantes|Rennes|Strasbourg|Nice|Levallois|Clichy|Boulogne|Neuilly))',
        md_clean, re.IGNORECASE
    )
    if m:
        # Cherche le contexte avant (numéro + rue)
        start = max(0, m.start() - 80)
        context = md_clean[start:m.end()]
        context = re.sub(r'[\n\r]+', ' ', context).strip()
        cleaned = _clean(context)
        if cleaned and len(cleaned) > 8:
            return cleaned
        return _clean(m.group(1))

    return None


def extract_country(md, website_url=None):
    """
    Détecte le pays d'une entreprise.
    Priorité : TLD domaine > code postal > contexte adresse.
    Retourne UNE seule valeur (pas de concaténation).
    """
    # PRIORITÉ 1 : TLD du domaine (le plus fiable)
    domain_tlds = {
        '.tn': 'Tunisia', '.ma': 'Morocco', '.dz': 'Algeria',
        '.fr': 'France', '.de': 'Germany', '.es': 'Spain',
        '.it': 'Italy', '.be': 'Belgium', '.ch': 'Switzerland',
        '.co.uk': 'United Kingdom', '.nl': 'Netherlands', '.se': 'Sweden',
        '.jp': 'Japan', '.cn': 'China', '.in': 'India',
        '.br': 'Brazil', '.au': 'Australia', '.sg': 'Singapore',
        '.ca': 'Canada', '.sn': 'Senegal',
    }
    if website_url:
        url_lower = website_url.lower()
        for tld, country in domain_tlds.items():
            if url_lower.endswith(tld) or tld + '/' in url_lower or tld + '?' in url_lower:
                return country

    # PRIORITÉ 2 : Détection par ville/indice géographique fort
    # Tunisie : ville + code postal (les 2 ordres possibles)
    tunisian_cities = r'Tunis(?:ie)?|Ariana|Sfax|Sousse|Bizerte|Nabeul|Monastir|Ben\s+Arous|Gab[eè]s|Kairouan'
    if re.search(rf'\b\d{{4}}\s+(?:{tunisian_cities})\b', md, re.IGNORECASE):
        return "Tunisia"
    if re.search(rf'\b(?:{tunisian_cities})\s+\d{{4}}\b', md, re.IGNORECASE):
        return "Tunisia"
    # "Tunisie" seul comme mot-clé fort (si pas autre pays explicite)
    if re.search(r'\bTunisie\b', md, re.IGNORECASE):
        return "Tunisia"
    
    # France : code postal + ville (format FR)
    french_cities = r'Paris|Lyon|Marseille|Levallois|Toulouse|Bordeaux|Lille|Nantes|Strasbourg|Nice|Rennes'
    if re.search(rf'\b\d{{5}}\s+(?:{french_cities})\b', md, re.IGNORECASE):
        return "France"
    
    # Maroc : code postal + ville
    moroccan_cities = r'Casablanca|Rabat|Marrakech|Tangier|Fez|Agadir'
    if re.search(rf'\b\d{{5}}\s+(?:{moroccan_cities})\b', md, re.IGNORECASE):
        return "Morocco"

    # PRIORITÉ 3 : Contexte adresse explicite
    CONTEXT_KEYWORDS = r'(?:siege|headquarter|head\s+office|based\s+in|located|adresse|address|registered)'
    countries_map = {
        "Tunisia": "Tunisia", "Tunisie": "Tunisia",
        "Morocco": "Morocco", "Maroc": "Morocco",
        "Algeria": "Algeria", "Algerie": "Algeria",
        "France": "France",
        "USA": "USA", "United States": "USA",
        "United Kingdom": "United Kingdom", "UK": "United Kingdom",
        "Germany": "Germany", "Deutschland": "Germany",
        "Spain": "Spain", "Italy": "Italy",
        "Belgium": "Belgium", "Switzerland": "Switzerland",
        "Canada": "Canada", "Senegal": "Senegal",
        "Netherlands": "Netherlands", "Sweden": "Sweden",
        "Japan": "Japan", "China": "China", "India": "India",
        "Brazil": "Brazil", "Australia": "Australia",
        "Singapore": "Singapore", "South Korea": "South Korea",
    }

    for country_label, country_normalized in countries_map.items():
        pattern = rf'{CONTEXT_KEYWORDS}[^\n]{{0,100}}{re.escape(country_label)}'
        if re.search(pattern, md, re.IGNORECASE):
            return country_normalized

    return None

def extract_internal_urls(md, base_url):
    """Garde pour compatibilite — remplace par navigation/link_scorer dans le pipeline."""
    TARGET_PATTERNS = [
        "about", "a-propos", "company", "entreprise",
        "team", "equipe", "leadership", "management",
        "contact", "clients", "customers", "references",
        "services", "solutions", "products",
        "investors", "investisseurs", "finance",
        "press", "presse", "news",
    ]
    IMAGE_EXT = {'.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif'}

    found = {}
    all_links = re.findall(r'\[([^\]]*)\]\((https?://[^\)]+)\)', md)

    for label, url in all_links:
        url = re.split(r'\s+["\']', url)[0].strip()
        url = url.rstrip("\" ")

        if any(url.lower().endswith(ext) for ext in IMAGE_EXT):
            continue
        if _is_social_url(url):
            continue

        if base_url:
            base_domain = base_url.split("/")[2] if len(base_url.split("/")) > 2 else ""
            if base_domain and base_domain not in url:
                continue

        for pattern in TARGET_PATTERNS:
            if pattern in url.lower() and pattern not in found:
                found[pattern] = url
                break

    return found
