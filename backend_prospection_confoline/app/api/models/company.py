"""
app/api/models/company.py
Modèles Pydantic — Entreprises + Enrichissements
"""
from datetime import datetime
from typing import Any
from pydantic import BaseModel


class EnrichmentOut(BaseModel):
    source: str           # "linkedin", "finance", "reviews", etc.
    data: dict[str, Any]
    scraped_at: datetime | None = None


class CompanyOut(BaseModel):
    id: str
    company_name: str
    website_url: str
    sector: str | None = None
    company_size: str | None = None
    headquarters: str | None = None
    founded: str | None = None
    lead_score: float | None = None
    enrichments: list[EnrichmentOut] = []
    created_at: datetime
    updated_at: datetime | None = None


class CompanyList(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[CompanyOut]


class SearchResult(BaseModel):
    total: int
    query: str
    hits: list[CompanyOut]
