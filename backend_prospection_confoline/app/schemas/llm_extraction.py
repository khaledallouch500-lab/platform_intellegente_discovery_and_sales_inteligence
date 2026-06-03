"""
schemas/llm_extraction.py
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
Contrats Pydantic v2 stricts pour la sortie du pipeline B2B.
Chaque champ est typÃ©, validÃ©, et documentÃ©.
Anti-hallucination : les champs invalides sont mis Ã  None automatiquement.
"""

from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# SUB-SCHEMAS
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

class FinancialYear(BaseModel):
    """DonnÃ©es financiÃ¨res pour une annÃ©e donnÃ©e."""
    year:       Optional[str]   = Field(None, description="AnnÃ©e fiscale ex: 2023")
    revenue:    Optional[int]   = Field(None, description="Chiffre d'affaires en euros")
    ebitda:     Optional[int]   = Field(None, description="EBITDA en euros")
    result:     Optional[int]   = Field(None, description="RÃ©sultat net en euros")
    equity:     Optional[int]   = Field(None, description="Capitaux propres en euros")
    debt:       Optional[int]   = Field(None, description="Dettes financiÃ¨res en euros")


class ExecutiveInfo(BaseModel):
    """Dirigeant ou administrateur."""
    name:   str
    role:   Optional[str] = None

class EmployeesInfo(BaseModel):
    """Fourchette d'effectif."""
    min:    Optional[int] = None
    max:    Optional[int] = None
    label:  Optional[str] = None


class FinanceData(BaseModel):
    """DonnÃ©es financiÃ¨res â€” Pappers (FR) ou Yahoo Finance (autres)."""
    source:           Optional[str]           = Field(None, description="pappers | yahoo_finance")
    siren:            Optional[str]           = Field(None, description="NumÃ©ro SIREN (FR)")
    siret:            Optional[str]           = Field(None, description="NumÃ©ro SIRET (FR)")
    vat_number:       Optional[str]           = Field(None, description="TVA intracommunautaire")
    legal_form:       Optional[str]           = Field(None, description="Forme juridique")
    creation_year:    Optional[str]           = Field(None, description="AnnÃ©e de crÃ©ation")
    capital:          Optional[str]           = Field(None, description="Capital social")
    naf_code:         Optional[str]           = Field(None, description="Code NAF")
    sector:           Optional[str]           = Field(None, description="Secteur d'activitÃ©")
    employees:        Optional[EmployeesInfo] = None
    executives:       list[ExecutiveInfo]     = Field(default_factory=list)
    financials:       Optional[FinancialYear] = None
    finance_year:     Optional[str]           = Field(None, description="DerniÃ¨re annÃ©e fiscale")
    finance_history:  Optional[dict]          = Field(None, description="Historique financier")

    @field_validator("siren")
    @classmethod
    def validate_siren(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        digits = "".join(c for c in v if c.isdigit())
        return digits if len(digits) == 9 else None


class ReviewScore(BaseModel):
    """Score et distribution des avis."""
    note_globale:       Optional[float]      = None
    mention:            Optional[str]        = None
    nombre_avis:        Optional[int]        = None
    distribution_etoiles: Optional[dict]    = None

    @field_validator("note_globale", mode="before")
    @classmethod
    def parse_note(cls, v):
        if isinstance(v, str):
            return float(v.replace(",", "."))
        return v

    @field_validator("nombre_avis", mode="before")
    @classmethod
    def parse_nombre_avis(cls, v):
        if isinstance(v, str):
            return int(v.replace(" ", "").replace(",", "").replace(".", ""))
        return v


class ReviewComment(BaseModel):
    """Un avis client individuel."""
    author:     Optional[str] = None
    rating:     Optional[str] = None
    date:       Optional[str] = None
    comment:    Optional[str] = None


class ReviewsData(BaseModel):
    """DonnÃ©es Trustpilot."""
    platform:       Optional[str]           = Field(None, description="trustpilot | google")
    rating:         Optional[str]           = None
    review_count:   Optional[str]           = None
    score:          Optional[ReviewScore]   = None
    resume_ia:      Optional[str]           = Field(None, description="RÃ©sumÃ© IA des avis")
    reviews:        list[ReviewComment]     = Field(default_factory=list)
    trustpilot_url: Optional[str]           = None
    error:          Optional[str]           = None


class ArticleItem(BaseModel):
    """Un article de presse ou blog."""
    titre:              Optional[str] = None
    url:                Optional[str] = None
    source:             Optional[str] = None
    date_publication:   Optional[str] = None
    langue:             Optional[str] = None
    auteur:             Optional[str] = None
    extrait:            Optional[str] = None
    texte_complet:      Optional[str] = None
    mots_cles:          list[str]     = Field(default_factory=list)


class ArticlesData(BaseModel):
    """DonnÃ©es articles â€” GNews + blog interne."""
    total:      int               = 0
    articles:   list[ArticleItem] = Field(default_factory=list)
    error:      Optional[str]     = None


class LinkedInData(BaseModel):
    """DonnÃ©es LinkedIn de l'entreprise."""
    linkedin_url:   Optional[str] = None
    description:    Optional[str] = None
    sector:         Optional[str] = None
    company_size:   Optional[str] = None
    headquarters:   Optional[str] = None
    founded:        Optional[str] = None
    specialties:    list[str]     = Field(default_factory=list)
    followers:      Optional[int] = None
    error:          Optional[str] = None


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# PROVENANCE
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€


class EcommerceData(BaseModel):
    """Stack technique et detection e-commerce â€” TechExtractor (Wappalyzer OSS)."""
    is_ecommerce:           bool           = False
    ecommerce_confidence:   float          = Field(0.0, ge=0.0, le=100.0)
    ecommerce_signals:      list[str]      = Field(default_factory=list)
    platform:               list[str]      = Field(default_factory=list)
    cms:                    list[str]      = Field(default_factory=list)
    frontend_framework:     list[str]      = Field(default_factory=list)
    payment_gateways:       list[str]      = Field(default_factory=list)
    analytics:              list[str]      = Field(default_factory=list)
    crm_marketing:          list[str]      = Field(default_factory=list)
    shipping:               list[str]      = Field(default_factory=list)
    security:               list[str]      = Field(default_factory=list)
    cdn:                    list[str]      = Field(default_factory=list)
    hosting:                list[str]      = Field(default_factory=list)
    live_chat:              list[str]      = Field(default_factory=list)
    review_platform:        list[str]      = Field(default_factory=list)
    technologies_count:     int            = 0
    all_technologies:       dict[str, str] = Field(default_factory=dict)
    scan_duration_ms:       float          = 0.0
    error:                  Optional[str]  = None

class ProvenanceRecord(BaseModel):
    """TraÃ§abilitÃ© d'un champ extrait."""
    source:         str                   # web_scraper | linkedin | pappers | yahoo | trustpilot | gnews
    method:         str                   # regex | ollama | scraping | api
    confidence:     float = Field(1.0, ge=0.0, le=1.0)
    recorded_at:    Optional[str] = None


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# BUNDLE FINAL
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

class CompanyBundle(BaseModel):
    """
    Sortie finale du pipeline pour une entreprise.
    AgrÃ¨ge toutes les phases : web, LinkedIn, finance, reviews, articles.
    """
    # MÃ©tadonnÃ©es job
    job_id:         str
    scraped_url:    str

    # IdentitÃ©
    company_name:   str
    website_url:    Optional[str] = None
    linkedin_url:   Optional[str] = None
    logo_url:       Optional[str] = None

    # Contact
    email:          Optional[str] = None
    phone:          Optional[str] = None
    address:        Optional[str] = None
    country:        Optional[str] = None
    region:         Optional[str] = None

    # Description
    description:    Optional[str] = None
    tagline:        Optional[str] = None
    services:       list[str]     = Field(default_factory=list)
    technologies:   list[str]     = Field(default_factory=list)
    clients:        list[str]     = Field(default_factory=list)
    certifications: list[str]     = Field(default_factory=list)
    languages:      list[str]     = Field(default_factory=list)

    # Sources enrichies
    linkedin:       Optional[LinkedInData] = None
    finance_pappers: Optional[FinanceData] = None
    finance_yahoo:   Optional[FinanceData] = None
    reviews:        Optional[ReviewsData]   = None
    articles:       Optional[ArticlesData]  = None
    ecommerce:      Optional[EcommerceData]  = None

    # QualitÃ©
    provenance:     dict[str, ProvenanceRecord] = Field(default_factory=dict)
    completeness:   float = Field(0.0, ge=0.0, le=1.0, description="Score de complÃ©tude 0â†’1")

    @model_validator(mode="after")
    def compute_completeness(self) -> "CompanyBundle":
        """Calcule automatiquement le score de complÃ©tude."""
        fields = [
            self.email, self.phone, self.address, self.country,
            self.description, self.linkedin, self.finance_pappers, self.finance_yahoo, self.ecommerce,
            self.reviews, self.articles,
        ]
        filled = sum(1 for f in fields if f is not None)
        self.completeness = round(filled / len(fields), 2)
        return self

