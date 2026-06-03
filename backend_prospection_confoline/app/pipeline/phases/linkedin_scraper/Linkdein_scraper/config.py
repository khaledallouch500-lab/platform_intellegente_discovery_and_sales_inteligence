from pathlib import Path

EMAIL        = "hajerjallouli6@gmail.com"
PASSWORD     = "oumaima5545"
SESSION_FILE = Path(r"C:\Users\khaled\Contacts Script\session.json")
OUTPUT_JSON  = Path("resultats.json")
MAX_MEMBERS  = 20


OUTPUT_FINAL = Path("output/final")
LOGS_DIR = Path("logs")
PROGRESS_FILE = Path("progress.json")
BASE_DIR = Path(".")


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

OUTPUT_CSV = Path("output/results.csv")
