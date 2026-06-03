"""
app/etl/bronze.py — ETL Bronze intégré au backend FastAPI
Wrapper autour de ETL_script.py (situé à la racine du projet scraping)

Usage depuis le backend :
    from app.etl.bronze import run_bronze_etl
    company_ref = run_bronze_etl("C:/chemin/vers/data/AXONAUT")
"""

import sys
import os
import logging
from pathlib import Path
from uuid import uuid4

from dotenv import load_dotenv
load_dotenv()

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# Chemin vers ETL_script.py — modifiable via .env : ETL_SCRIPT_DIR=...
# ─────────────────────────────────────────────────────────────────────────────
ETL_SCRIPT_DIR = Path(os.getenv(
    "ETL_SCRIPT_DIR",
    r"C:\Users\khaled\Contacts Script"
))


def _load_etl_module():
    """Importe ETL_script depuis le bon dossier."""
    etl_dir = str(ETL_SCRIPT_DIR)
    if etl_dir not in sys.path:
        sys.path.insert(0, etl_dir)
    import importlib
    import ETL_script as etl
    importlib.reload(etl)
    return etl


def run_bronze_etl(company_dir: str, pipeline_run_id: str = None) -> str:
    """
    Lance l'ETL Bronze pour une entreprise.

    Args:
        company_dir     : chemin vers le dossier contenant les JSONs
        pipeline_run_id : UUID du run (généré automatiquement si absent)

    Returns:
        company_ref : UUID unique de cette entreprise dans le batch
    """
    run_id      = pipeline_run_id or str(uuid4())
    company_ref = str(uuid4())
    data_dir    = Path(company_dir)

    logger.info(f"[Bronze ETL] START — run={run_id} | dir={data_dir.name}")

    try:
        etl = _load_etl_module()
    except Exception as e:
        logger.error(f"[Bronze ETL] Impossible de charger ETL_script.py : {e}")
        logger.error(f"  Vérifier ETL_SCRIPT_DIR={ETL_SCRIPT_DIR} dans .env")
        raise

    def load_if_exists(func, filename: str):
        path = data_dir / filename
        if path.exists():
            try:
                func(str(path), run_id, company_ref)
                logger.info(f"  OK {filename}")
            except Exception as e:
                logger.error(f"  ERREUR {filename} : {e}")
        else:
            logger.debug(f"  ABSENT {filename} — ignoré")

    load_if_exists(etl.load_web_scraper,     "web_intelligence.json")
    load_if_exists(etl.load_linkedin,        "linkedin.json")
    load_if_exists(etl.load_pappers,         "finance_pappers.json")
    load_if_exists(etl.load_yahoo,           "finance_yahoo.json")
    load_if_exists(etl.load_news,            "articles.json")
    load_if_exists(etl.load_reviews,         "reviews.json")
    load_if_exists(etl.load_stack_extractor, "tech_stack.json")

    try:
        etl.cur.close()
        etl.conn.close()
    except Exception:
        pass

    logger.info(f"[Bronze ETL] DONE — company_ref={company_ref}")
    return company_ref


if __name__ == "__main__":
    import argparse
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="Bronze ETL — test direct")
    parser.add_argument("--dir", required=True, help="Dossier des JSONs ex: data/AXONAUT")
    args = parser.parse_args()
    ref = run_bronze_etl(args.dir)
    print(f"\n✅ company_ref = {ref}")
