"""
extraction/schema.py — Structure JSON finale du pipeline Sales Intelligence
===========================================================================
Définit le schéma de sortie, le mapping région, et les fonctions de merge.

CORRECTIONS :
  - Bug 2 : merge_into() valide le type des champs liste avant d'accepter
  - Bug 2 : team_members string rejeté, doit être liste de dicts
"""

from uuid import uuid4

# ── Mapping Pays → Région ──────────────────────────────────────────────────────
_COUNTRY_REGION = {
    # MENA
    "Tunisia": "MENA", "Morocco": "MENA", "Algeria": "MENA",
    "Egypt": "MENA", "Libya": "MENA", "Lebanon": "MENA",
    "Saudi Arabia": "MENA", "UAE": "MENA", "Qatar": "MENA",
    "Kuwait": "MENA", "Bahrain": "MENA", "Oman": "MENA",
    "Jordan": "MENA", "Iraq": "MENA", "Syria": "MENA",
    # Europe
    "France": "Europe", "Germany": "Europe", "UK": "Europe",
    "United Kingdom": "Europe", "Netherlands": "Europe", "Belgium": "Europe",
    "Spain": "Europe", "Italy": "Europe", "Switzerland": "Europe",
    "Luxembourg": "Europe", "Sweden": "Europe", "Norway": "Europe",
    "Denmark": "Europe", "Finland": "Europe", "Poland": "Europe",
    "Portugal": "Europe", "Austria": "Europe", "Ireland": "Europe",
    "Czech Republic": "Europe", "Romania": "Europe", "Hungary": "Europe",
    "Slovakia": "Europe", "Serbia": "Europe", "Croatia": "Europe",
    # North America
    "USA": "North America", "United States": "North America",
    "Canada": "North America", "Mexico": "North America",
    # Asia Pacific
    "India": "Asia Pacific", "Singapore": "Asia Pacific",
    "Japan": "Asia Pacific", "China": "Asia Pacific",
    "South Korea": "Asia Pacific", "Australia": "Asia Pacific",
    "New Zealand": "Asia Pacific", "Malaysia": "Asia Pacific",
    "Indonesia": "Asia Pacific", "Thailand": "Asia Pacific",
    "Vietnam": "Asia Pacific", "Philippines": "Asia Pacific",
    # Africa
    "South Africa": "Africa", "Nigeria": "Africa", "Senegal": "Africa",
    "Kenya": "Africa", "Ghana": "Africa", "Ethiopia": "Africa",
    "Tanzania": "Africa", "Cameroon": "Africa", "Ivory Coast": "Africa",
    # South America
    "Brazil": "South America", "Argentina": "South America",
    "Chile": "South America", "Colombia": "South America",
    "Peru": "South America",
}

# Champs qui doivent obligatoirement être des listes
_LIST_FIELDS = {"services", "partners", "clients", "technologies"}

# Champs qui doivent être une liste de dicts {name, title}
_LIST_OF_DICTS_FIELDS = {"team_members"}


def get_region(country: str | None) -> str | None:
    """Retourne la région à partir du pays."""
    if not country:
        return None
    for k, v in _COUNTRY_REGION.items():
        if k.lower() == country.lower() or k.lower() in country.lower():
            return v
    return None


def build_empty_company(website_url: str) -> dict:
    """Crée un dict entreprise vide avec le schéma final."""
    return {
        # ── Identité ──────────────────────────────────────────────────────────
        "company_id":   str(uuid4()),
        "company_name": None,
        "website_url":  website_url,
        "logo_url":     None,
        "linkedin_url": None,
        # ── Contact ───────────────────────────────────────────────────────────
        "email":        None,
        "phone":        None,
        "address":      None,
        # ── Géographie ────────────────────────────────────────────────────────
        "region":       None,
        "country":      None,
        # ── Activité ──────────────────────────────────────────────────────────
        "services":     None,
        "partners":     None,
        "clients":      None,
        "team_members": None,
        # ── Données entreprise ────────────────────────────────────────────────
        "founded_year": None,
        "company_size": None,
        "finance": {
            "revenue": None,
            "chiffre_affaire": {
                "how_much": None,
                "year":     None,
            }
        },
        "technologies": None,
    }


def _is_empty(value) -> bool:
    """Retourne True si la valeur est vide / non renseignée."""
    if value is None:
        return True
    if isinstance(value, str) and not value.strip():
        return True
    if isinstance(value, (list, dict)) and not value:
        return True
    return False



def _validate_type(key: str, value) -> bool:
    """
    FIX Bug 2 — Vérifie que la valeur a le bon type pour le champ.
    Retourne False si le type est invalide (la valeur sera ignorée).
    """
    if key in _LIST_FIELDS:
        if not isinstance(value, list):
            return False
        # Tous les éléments doivent être des strings non vides
        return any(isinstance(s, str) and s.strip() for s in value)

    if key in _LIST_OF_DICTS_FIELDS:
        if not isinstance(value, list):
            # team_members = "50+" ou team_members = 30 → rejeté
            return False
        # Au moins un dict {name, title} valide
        return any(
            isinstance(item, dict)
            and isinstance(item.get("name"), str)
            and isinstance(item.get("title"), str)
            and item["name"].strip()
            and item["title"].strip()
            for item in value
        )

    return True


def merge_into(company: dict, data: dict) -> dict:
    """
    Fusionne `data` dans `company`.
    - Scalaires : écrase seulement si company[key] est vide
    - Listes (services, technologies...) : UNION sans doublons (insensible casse)
    - finance : merge imbriqué
    - Ne jamais écraser une valeur non-null par None
    """
    for key, value in data.items():
        if _is_empty(value):
            continue

        if key == "finance" and isinstance(value, dict):
            _merge_finance(company, value)
            continue

        if not _validate_type(key, value):
            import logging
            logging.getLogger(__name__).warning(
                f"  merge_into : champ '{key}' ignoré (type invalide : "
                f"{type(value).__name__} = {repr(value)[:50]})"
            )
            continue

        # ── Champs liste : union sans doublons ──────────────────────────────
        if key in _LIST_FIELDS and isinstance(value, list):
            existing = company.get(key)
            if not isinstance(existing, list):
                existing = []
            seen: set[str] = {s.lower().strip() for s in existing if isinstance(s, str)}
            added = 0
            for item in value:
                if isinstance(item, str) and item.lower().strip() not in seen:
                    existing.append(item)
                    seen.add(item.lower().strip())
                    added += 1
            company[key] = existing if existing else None
            if added:
                import logging
                logging.getLogger(__name__).debug(
                    f"  merge_into : '{key}' +{added} items → {len(existing)} total"
                )

        # ── Scalaires : écrase seulement si vide ────────────────────────────
        elif _is_empty(company.get(key)):
            company[key] = value

    return company


def _merge_finance(company: dict, finance_data: dict) -> None:
    """Fusionne les données finance sans écraser les valeurs existantes."""
    f = company.setdefault("finance", {
        "revenue": None,
        "chiffre_affaire": {"how_much": None, "year": None}
    })

    if not _is_empty(finance_data.get("revenue")) and _is_empty(f.get("revenue")):
        f["revenue"] = finance_data["revenue"]

    ca_new = finance_data.get("chiffre_affaire", {})
    ca_cur = f.setdefault("chiffre_affaire", {"how_much": None, "year": None})
    if not _is_empty(ca_new.get("how_much")) and _is_empty(ca_cur.get("how_much")):
        ca_cur["how_much"] = ca_new["how_much"]
    if not _is_empty(ca_new.get("year")) and _is_empty(ca_cur.get("year")):
        ca_cur["year"] = ca_new["year"]


# Champs publics exportés dans le JSON final (ordre d'affichage)
_PUBLIC_FIELDS = [
    "company_id", "company_name", "website_url", "logo_url", "linkedin_url",
    "email", "phone", "address", "region", "country",
    "services", "partners", "clients", "team_members",
    "founded_year", "company_size", "finance", "technologies",
]

# Champs de traitement interne — exclus du JSON final
_INTERNAL_FIELDS = {
    "raw_markdown", "source_file", "welcome_paragraphs",
    "secondary_pages", "scored_navigation", "scrape_method",
    "internal_urls", "_welcome_clean_text", "welcome_data",
    "secondary_data",
}


def to_final_json(company: dict) -> dict:
    """
    Retourne uniquement les champs publics du schéma final.
    Normalise les listes vides en null.
    Auto-déduit la région depuis le pays si region est null.
    Valide les types des champs liste dans le résultat final.
    """
    # Déduire la région si manquante
    if _is_empty(company.get("region")) and not _is_empty(company.get("country")):
        company["region"] = get_region(company["country"])

    result = {}
    for field in _PUBLIC_FIELDS:
        v = company.get(field)

        # Listes vides → null
        if isinstance(v, list) and len(v) == 0:
            v = None

        # FIX Bug 2 — Forcer null si le type est invalide dans le résultat final
        if v is not None and not _validate_type(field, v):
            v = None

        result[field] = v

    # S'assurer que finance a la bonne structure
    if not isinstance(result.get("finance"), dict):
        result["finance"] = {"revenue": None, "chiffre_affaire": {"how_much": None, "year": None}}

    # Normaliser website_url en minuscules
    if result.get("website_url"):
        result["website_url"] = result["website_url"].lower()

    return result