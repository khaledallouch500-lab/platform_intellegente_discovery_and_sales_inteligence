"""
extraction/md_to_json.py — Phase 2 : Regex extraction depuis la welcome page
=============================================================================

Extrait par regex depuis le raw_markdown de la welcome page :
  logo_url, linkedin_url, email, phone, address, country
  partners  — depuis balises img /partners/ AVANT clean_markdown()
  clients   — depuis balises img /customers/ AVANT clean_markdown() (si présents)

NOTE : services, founded_year, company_size, team_members NE SONT PAS extraits ici.
       Ils viennent des pages internes (Phase 5b dans Pipeline.py) et du LLM (Phase 3/6).
"""
import logging
from pathlib import Path


from .extractors import (
    extract_email, extract_phone, extract_linkedin,
    extract_website_url, extract_logo, extract_address,
    extract_country,
)
from .clean_internals import (
    clean_markdown, extract_paragraphs, extract_clean_text,
    extract_partners_from_images, extract_clients_from_images,
)
from .schema import build_empty_company, get_region

logger = logging.getLogger(__name__)


def process_markdown(file_path: str | Path) -> dict:
    """
    Lit le fichier .md de la welcome page et initialise le dict entreprise.

    Returns:
        Dict entreprise avec schéma final + champs internes :
          raw_markdown        — markdown brut (pour link extractor + Phase 5b)
          welcome_paragraphs  — paragraphes propres
          _welcome_clean_text — texte nettoyé pour LLM Phase 3
          source_file         — nom du fichier source
    """
    with open(file_path, "r", encoding="utf-8") as f:
        md = f.read()

    filename    = Path(file_path).name
    website_url = extract_website_url(md, filename)

    # Normaliser en minuscules
    if website_url:
        website_url = website_url.lower()

    # ── Extractions AVANT clean_markdown (images supprimées ensuite) ──────────
    partners_from_img = extract_partners_from_images(md)
    clients_from_img  = extract_clients_from_images(md)   # souvent vide sur welcome

    # ── Nettoyage ─────────────────────────────────────────────────────────────
    clean_md   = clean_markdown(md)
    paragraphs = extract_paragraphs(clean_md)
    clean_text = extract_clean_text(clean_md)

    # ── Construction du dict entreprise ──────────────────────────────────────
    company = build_empty_company(website_url or "")

    company["logo_url"]     = extract_logo(md)
    company["linkedin_url"] = extract_linkedin(md)
    company["email"]        = extract_email(md)
    company["phone"]        = extract_phone(md)
    company["address"]      = extract_address(md)

    country = extract_country(md, website_url=website_url)   
    company["country"] = country
    company["region"]  = get_region(country)

    # Partenaires depuis les logos de la welcome page (ex: Confoline)
    if partners_from_img:
        company["partners"] = partners_from_img
        logger.info(f"  → {len(partners_from_img)} partenaires depuis balises img welcome")

    # Clients sur welcome page (rare — généralement sur /customers)
    if clients_from_img:
        company["clients"] = clients_from_img
        logger.info(f"  → {len(clients_from_img)} clients depuis balises img welcome")

    # ── Champs internes ───────────────────────────────────────────────────────
    company["raw_markdown"]        = md
    company["welcome_paragraphs"]  = paragraphs
    company["_welcome_clean_text"] = clean_text
    company["source_file"]         = filename

    logger.info(f"  ✅ {filename} — {website_url} — {len(paragraphs)} paragraphes welcome")
    return company