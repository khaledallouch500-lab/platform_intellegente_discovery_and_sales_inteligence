"""
app/api/routers/companies.py
GET  /companies          → liste paginée (PostgreSQL)
GET  /companies/{id}     → fiche détaillée + enrichissements
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.core.dependencies import get_current_user
from app.api.models.auth import UserContext
from app.api.models.company import CompanyList, CompanyOut

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/companies", tags=["Companies"])


@router.get("/", response_model=CompanyList)
def list_companies(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sector: str | None = None,
    min_score: float | None = Query(None, ge=0, le=100),
    country: str | None = None,
    user: UserContext = Depends(get_current_user),
):
    """
    Liste filtrée des entreprises depuis PostgreSQL.
    Filtres disponibles : sector, min_score, country.
    TODO : brancher SQLAlchemy / asyncpg.
    """
    logger.info(f"[Companies] list → user={user.email} page={page} sector={sector}")

    # Placeholder — à remplacer par requête PostgreSQL
    # query = "SELECT * FROM companies WHERE sector=$1 AND lead_score>=$2 LIMIT $3 OFFSET $4"
    return CompanyList(total=0, page=page, page_size=page_size, items=[])


@router.get("/{company_id}", response_model=CompanyOut)
def get_company(
    company_id: str,
    include_enrichments: bool = Query(True),
    user: UserContext = Depends(get_current_user),
):
    """
    Fiche complète d'une entreprise avec tous ses enrichissements.
    TODO : brancher PostgreSQL + JOIN enrichissements.
    """
    logger.info(f"[Companies] get → {company_id} | user={user.email}")

    # Placeholder — à remplacer par requête PostgreSQL
    raise HTTPException(status_code=404, detail=f"Entreprise {company_id} non trouvée")
