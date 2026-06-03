"""
app/api/main.py
Point d'entrée FastAPI — lance avec :
    uvicorn app.api.main:app --reload --port 8000
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.core.config import settings
from app.api.routers import auth, companies, jobs, search

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s → %(message)s",
)
logger = logging.getLogger(__name__)


# ── Lifespan (startup / shutdown) ────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} démarré")
    logger.info(f"   Redis    → {settings.REDIS_URL}")
    logger.info(f"   Postgres → {settings.POSTGRES_URL}")
    logger.info(f"   Elastic  → {settings.ES_URL}")
    yield
    logger.info("🛑 API arrêtée")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="API B2B Scraping Pipeline — JWT + RBAC",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router, prefix="/api/v1")
app.include_router(jobs.router, prefix="/api/v1")
app.include_router(companies.router, prefix="/api/v1")
app.include_router(search.router, prefix="/api/v1")


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/health", tags=["System"])
def health():
    return JSONResponse({"status": "ok", "version": settings.APP_VERSION})


@app.get("/", tags=["System"])
def root():
    return {"message": f"{settings.APP_NAME} — voir /docs"}
