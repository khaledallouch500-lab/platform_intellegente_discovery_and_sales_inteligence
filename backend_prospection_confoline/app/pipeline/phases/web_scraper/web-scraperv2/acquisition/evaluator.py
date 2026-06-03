import re

BLOCKED_SIGNATURES = [
    "checkingyourbrowser", "attentionrequired", "cloudflare",
    "captcha", "securitycheck", "verifyingthesecurity", "rayid"
]
JS_BLOCKED = [
    "enable javascript", "javascript is required",
    "you need to enable javascript", "please enable javascript",
]

# Ces termes indiquent une vraie page legale SEULEMENT si ils dominent le contenu
# Une page /services peut avoir "privacy policy" dans son footer -> ne pas rejeter
WRONG_PAGE_TITLES = [
    "personal data protection",
    "terms of service",
    "terms and conditions",
    "legal notice",
    "politique de confidentialite",
    "mentions legales",
    "conditions generales d'utilisation",
]

NAV_INDICATORS = [
    "go to **", "skip to main content", "change location",
    "main navigation", "secondary menu", "header persistent",
]


def is_content_valid(markdown: str) -> bool:
    """Validation basique — utilisee par scrapper 1."""
    if not markdown:
        return False
    text = re.sub(r"\s+", "", markdown)
    if len(text) < 500:
        return False
    for s in BLOCKED_SIGNATURES:
        if s in text.lower():
            return False
    return True


def _is_legal_page(markdown: str) -> bool:
    """
    Detecte une vraie page legale (CGU, politique de confidentialite).
    Une page est legale si :
    - Le titre principal (H1/H2) contient un terme legal
    - OU plus de 40% des lignes parlent de legal/RGPD
    Evite de rejeter les pages /services qui ont juste un footer legal.
    """
    text_lower = markdown.lower()

    # Verifier le titre principal (premiers 500 chars)
    header = text_lower[:500]
    for sig in WRONG_PAGE_TITLES:
        if sig in header:
            return True

    # Garde-fou : pas d'évaluation densité sur pages trop courtes
    if len(text_lower.replace(' ', '')) < 1000:
        return False

    legal_terms = [
        "privacy policy", "cookie policy", "personal data",
        "data protection", "terms of service", "terms and conditions",
        "legal notice", "gdpr", "rgpd", "politique de confidentialite",
        "mentions legales", "conditions generales",
    ]
    cookie_banner_signatures = [
        "this website stores cookies",
        "we use cookies",
        "cookie consent",
        "by continuing to browse",
        "cookies on your computer",
    ]
    lines = [l.strip() for l in markdown.split('\n') if l.strip()]
    # Exclure les banners cookies — ce ne sont pas des pages légales
    lines = [
        l for l in lines
        if not any(sig in l.lower() for sig in cookie_banner_signatures)
    ]
    total_lines = max(len(lines), 1)
    legal_lines = sum(
        1 for line in lines
        if any(t in line.lower() for t in legal_terms)
    )

    # Vrai CGU : >30% des lignes sont légales
    # Footer normal : 5-10% → pas rejeté
    result = (legal_lines / total_lines) > 0.30
    print(f"[DEBUG _is_legal_page] total={total_lines} legal={legal_lines} ratio={legal_lines/total_lines:.2%} result={result}")
    return result


def evaluate_and_prepare(markdown: str) -> dict:
    """Evaluation avancee — utilisee par scrapper 2."""
    if not markdown:
        return {"action": "skip", "status": "too_short", "content": None, "confidence": 1.0}

    text_lower  = markdown.lower()
    text_clean  = re.sub(r"\s+", "", text_lower)
    lines       = [l.strip() for l in markdown.split('\n') if l.strip()]
    total_lines = len(lines)

    if len(text_clean) < 500:
        return {"action": "skip", "status": "too_short", "content": None, "confidence": 1.0}

    for sig in BLOCKED_SIGNATURES:
        if sig in text_clean:
            return {"action": "flaresolverr", "status": "bot_blocked", "content": None, "confidence": 0.95}

    for sig in JS_BLOCKED:
        if sig in text_lower:
            return {"action": "flaresolverr", "status": "js_blocked", "content": None, "confidence": 0.9}

    go_to_count = len(re.findall(r'go to \*\*', text_lower))
    nav_hits    = sum(1 for sig in NAV_INDICATORS if sig in text_lower)
    print(f"[DEBUG nav] go_to={go_to_count} nav_hits={nav_hits} total_lines={total_lines}")
    if go_to_count > 20 or (nav_hits >= 2 and total_lines > 150):
        real_content = _extract_after_nav(markdown)
        return {"action": "process", "status": "nav_dump", "content": real_content, "confidence": 0.85}
    # DEBUG temporaire
    if _is_legal_page(markdown):
        lines = [l for l in markdown.split('\n') if l.strip()]
        legal_terms = ["privacy policy", "cookie policy", "terms", "gdpr", "rgpd", "mentions legales"]
        legal_lines = [l for l in lines if any(t in l.lower() for t in legal_terms)]
        print(f"[DEBUG wrong_page] {len(legal_lines)}/{len(lines)} lignes légales")
        print(f"[DEBUG] Exemples: {legal_lines[:3]}")
        return {"action": "skip", "status": "wrong_page",}
    # Correction : detection intelligente des pages legales
    if _is_legal_page(markdown):
        return {"action": "skip", "status": "wrong_page", "content": None, "confidence": 0.85}

    return {"action": "process", "status": "valid", "content": markdown, "confidence": 0.9}


def _extract_after_nav(markdown: str) -> str:
    lines = markdown.split('\n')
    last_nav_idx = 0
    for i, line in enumerate(lines):
        if 'go to **' in line.lower() or 'header persistent' in line.lower():
            last_nav_idx = i
    real_content = '\n'.join(lines[last_nav_idx + 1:])
    return real_content.strip() if len(real_content.strip()) >= 200 else markdown