"""
app/api/routers/search.py
GET /search → full-text search Elasticsearch
"""
import logging

from fastapi import APIRouter, Depends, Query

from app.api.core.config import settings
from app.api.core.dependencies import get_current_user
from app.api.models.auth import UserContext
from app.api.models.company import SearchResult

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/search", tags=["Search"])


@router.get("/", response_model=SearchResult)
async def search_companies(
    q: str = Query(..., min_length=2, description="Texte de recherche"),
    sector: str | None = None,
    country: str | None = None,
    min_score: float | None = Query(None, ge=0, le=100),
    size: int = Query(10, ge=1, le=50),
    user: UserContext = Depends(get_current_user),
):
    """
    Recherche full-text via Elasticsearch.
    Filtres : sector, country, min_score (lead score).
    """
    logger.info(f"[Search] q='{q}' sector={sector} | user={user.email}")

    # Construction de la query Elasticsearch
    es_query: dict = {
        "size": size,
        "query": {
            "bool": {
                "must": [
                    {
                        "multi_match": {
                            "query": q,
                            "fields": [
                                "company_name^3",
                                "sector^2",
                                "headquarters",
                                "specialties",
                            ],
                        }
                    }
                ],
                "filter": [],
            }
        },
    }

    # Filtres optionnels
    if sector:
        es_query["query"]["bool"]["filter"].append(
            {"term": {"sector.keyword": sector}}
        )
    if country:
        es_query["query"]["bool"]["filter"].append(
            {"term": {"country.keyword": country}}
        )
    if min_score is not None:
        es_query["query"]["bool"]["filter"].append(
            {"range": {"lead_score": {"gte": min_score}}}
        )

    # TODO : brancher le client Elasticsearch
    # from elasticsearch import AsyncElasticsearch
    # es = AsyncElasticsearch([settings.ES_URL])
    # resp = await es.search(index=settings.ES_INDEX, body=es_query)
    # hits = [CompanyOut(**h["_source"]) for h in resp["hits"]["hits"]]

    return SearchResult(total=0, query=q, hits=[])
