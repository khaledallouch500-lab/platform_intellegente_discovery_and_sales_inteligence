"""
pipeline/normalizer.py
─────────────────────────────────────────────────────────────
Couche de normalisation des données brutes.
Appliquée AVANT chaque appel aux scrapers et APRÈS réception des résultats.

Fonctions :
  - normalize_company_name()  → corrige ALL CAPS, acronymes connus
  - normalize_country()       → unifie les noms de pays
  - normalize_phone()         → nettoie les numéros de téléphone
  - normalize_raw_dict()      → normalise un dict brut complet
"""

from __future__ import annotations

import re

# ─────────────────────────────────────────────────────────────
# CONSTANTES
# ─────────────────────────────────────────────────────────────

_FORCE_UPPER: set[str] = {
    "IBM", "SAP", "BNP", "LVMH", "AXA", "EDF", "GDF", "SFR",
    "TF1", "M6", "KPMG", "EY", "PWC", "HP", "ABB", "CMA",
}

_FORCE_CASING: dict[str, str] = {
    "hubspot":      "HubSpot",
    "salesforce":   "Salesforce",
    "linkedin":     "LinkedIn",
    "deloitte":     "Deloitte",
    "mckinsey":     "McKinsey",
    "accenture":    "Accenture",
    "capgemini":    "Capgemini",
    "wavestone":    "Wavestone",
    "devoteam":     "Devoteam",
    "ovhcloud":     "OVHcloud",
    "payfit":       "PayFit",
    "pennylane":    "Pennylane",
    "qonto":        "Qonto",
    "spendesk":     "Spendesk",
    "pwc":          "PwC",
}

_COUNTRY_ALIASES: dict[str, str] = {
    "france":           "France",
    "fr":               "France",
    "french":           "France",
    "usa":              "United States",
    "us":               "United States",
    "united states":    "United States",
    "uk":               "United Kingdom",
    "united kingdom":   "United Kingdom",
    "great britain":    "United Kingdom",
    "germany":          "Germany",
    "deutschland":      "Germany",
    "de":               "Germany",
    "spain":            "Spain",
    "espagne":          "Spain",
    "italy":            "Italy",
    "italie":           "Italy",
    "tunisia":          "Tunisia",
    "tunisie":          "Tunisia",
    "tn":               "Tunisia",
    "morocco":          "Morocco",
    "maroc":            "Morocco",
    "belgium":          "Belgium",
    "belgique":         "Belgium",
    "switzerland":      "Switzerland",
    "suisse":           "Switzerland",
    "netherlands":      "Netherlands",
    "pays-bas":         "Netherlands",
    "canada":           "Canada",
    "ca":               "Canada",
}

_FAKE_PHONES: set[str] = {
    "0000000000", "1111111111", "2222222222", "0123456789",
    "1234567890", "9999999999",
}


# ─────────────────────────────────────────────────────────────
# COMPANY NAME
# ─────────────────────────────────────────────────────────────

def normalize_company_name(name: str) -> str:
    """
    Normalise un nom d'entreprise avant appel API/scraper.

    Priorités :
      1. Vide → retourne vide
      2. Nom connu dans _FORCE_CASING → casse exacte
      3. Acronyme court connu (_FORCE_UPPER) → garde MAJUSCULES
      4. ALL CAPS long (>3 chars) → title case
      5. Sinon → inchangé
    """
    if not name:
        return name

    name = name.strip()
    lower = name.lower()

    if lower in _FORCE_CASING:
        return _FORCE_CASING[lower]

    if name.upper() == name and name in _FORCE_UPPER:
        return name

    if name.upper() == name and len(name) > 3:
        # title() + re-upper les suffixes légaux
        name = name.title()
        for suffix in ("Se", "Sa", "Sas", "Sarl", "Snc", "Nv", "Plc", "Llc",
                       "Ltd", "Inc", "Corp", "Gmbh", "Ag", "Bv", "Srl"):
            name = re.sub(rf"\b{suffix}\b", suffix.upper(), name)

    return name


# ─────────────────────────────────────────────────────────────
# COUNTRY
# ─────────────────────────────────────────────────────────────

def normalize_country(country: str | None) -> str | None:
    """Unifie les variantes de noms de pays."""
    if not country:
        return None
    return _COUNTRY_ALIASES.get(country.strip().lower(), country.strip())


# ─────────────────────────────────────────────────────────────
# PHONE
# ─────────────────────────────────────────────────────────────

def normalize_phone(phone: str | None) -> str | None:
    """
    Nettoie un numéro de téléphone brut.
    - Supprime labels préfixes (TN:, US:, **)
    - Corrige les parenthèses parasites ex: (+216)→+216
    - Rejette les faux numéros (000, séquentiels)
    """
    if not phone:
        return None

    # Supprime labels préfixes
    phone = re.sub(r"^[^+0-9]*(?=[+0-9])", "", phone).strip()
    # Supprime markdown bold **
    phone = re.sub(r"\*+", "", phone).strip()
    # Corrige (+216) 71... → +216 71...
    phone = re.sub(r"^\(([+]\d)", r"\1", phone).strip()
    # Corrige +216) 71... → +216 71...
    phone = re.sub(r"([+]\d{1,3})\)", r"\1", phone).strip()
    # Supprime ) en début absolu
    phone = phone.lstrip(")(").strip()
    # Supprime ) en fin
    phone = phone.rstrip(")").strip()

    digits = re.sub(r"\D", "", phone)

    if digits in _FAKE_PHONES:
        return None
    if not digits or len(set(digits)) == 1:
        return None
    if digits.count("0") > len(digits) * 0.6:
        return None
    if len(digits) < 7:
        return None

    return phone if phone else None


# ─────────────────────────────────────────────────────────────
# DICT COMPLET
# ─────────────────────────────────────────────────────────────

def normalize_raw_dict(raw: dict) -> dict:
    """
    Normalise un dict brut sorti d'un scraper.
    Applique toutes les normalisations disponibles.
    """
    if not isinstance(raw, dict):
        return raw

    result = raw.copy()

    if "company_name" in result:
        result["company_name"] = normalize_company_name(result["company_name"] or "")

    if "country" in result:
        result["country"] = normalize_country(result.get("country"))

    if "phone" in result:
        result["phone"] = normalize_phone(result.get("phone"))

    # Nettoie les listes de strings (services, technologies...)
    for list_field in ("services", "technologies", "clients", "certifications"):
        if list_field in result and isinstance(result[list_field], list):
            result[list_field] = [
                s.strip() for s in result[list_field]
                if isinstance(s, str) and s.strip()
            ]

    return result