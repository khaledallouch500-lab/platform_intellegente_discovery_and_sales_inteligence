from pathlib import Path
# finance_scraper/config.py
"""
Configuration centralisée — finance_scraper.
Tous les flags et seuils ici, jamais dans le code métier.
"""

# ========== CRAWL4AI ==========
CRAWL4AI_HEADLESS   = True
CRAWL4AI_TIMEOUT    = 60000      # ms — timeout page entreprise
CRAWL4AI_DELAY      = 2.0        # secondes — attente après chargement
CRAWL4AI_VERBOSE    = False
CRAWL4AI_MAX_RETRIES = 2

# ========== USER AGENTS ==========
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
]

# ========== PAPPERS ==========
PAPPERS_BASE_URL = "https://www.pappers.fr"
PAPPERS_TIMEOUT  = 15

# ========== YAHOO FINANCE ==========
YAHOO_BASE_URL = "https://finance.yahoo.com"
YAHOO_TIMEOUT  = 20

# ========== SCORING / MATCHING ==========
MIN_SCORE_PAPPERS = 0.50   # 0–100 normalisé → 0.0–1.0
MIN_SCORE_YAHOO   = 0.35   # _match_score yahoo (déjà 0.0–1.0)

# ========== STRATÉGIE ROUTAGE ==========
# France  → Pappers d'abord, fallback Yahoo si échec
# Autres  → Yahoo directement
# Inconnu → Yahoo si TRY_YAHOO_IF_NO_COUNTRY, sinon rien
FALLBACK_YAHOO_IF_PAPPERS_FAILS = True
TRY_YAHOO_IF_NO_COUNTRY         = True

# ========== PAYS ==========
FRANCE_VARIANTS = {
    "france", "fr", "french", "française",
    "francaise", "france metropolitaine"
}

# ========== OUTPUT ==========
FINANCE_OUTPUT_DIR = "output/finance"
FINANCE_CACHE_DIR  = "cache/finance"


OUTPUT_JSON = Path("output/result")
OUTPUT_FINAL = Path("output/final")
LOGS_DIR = Path("logs")
PROGRESS_FILE = Path("progress.json")
BASE_DIR = Path(".")


OUTPUT_JSON = Path("output/result")
OUTPUT_FINAL = Path("output/final")
LOGS_DIR = Path("logs")
PROGRESS_FILE = Path("progress.json")
BASE_DIR = Path(".")


# Constantes requises par Pipeline2.py
OUTPUT_MD = Path("output/md")
STOP_ON_ERROR = False
SAVE_PARTIAL_RESULTS = True
SCORER_TOP_K = 5
SCORER_MAX_PER_CAT = 2
DELAY_BETWEEN_URLS_MIN = 3
DELAY_BETWEEN_URLS_MAX = 8
OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.1:8b"
