from pathlib import Path
# config.py — Headers HTTP et constantes globales

NB_COMMENTAIRES = 15  # ← change ce chiffre pour plus/moins de commentaires

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/121.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Referer": "https://www.google.com/",
    "DNT": "1",
}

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


# User agents
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_0) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
]
