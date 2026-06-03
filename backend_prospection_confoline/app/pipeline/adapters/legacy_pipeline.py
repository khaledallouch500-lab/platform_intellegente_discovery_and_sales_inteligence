"""
pipeline/adapters/legacy_pipeline.py
─────────────────────────────────────────────────────────────
Pont vers le pipeline existant (run_pipeline.py standalone).

Ce module sert d'ADAPTATEUR — il permet de réutiliser
le code existant sans le réécrire, via import direct.

Règles :
  - Chaque fonction gère son propre sys.path
  - Le cache sys.modules est purgé avant chaque import sensible
  - Les erreurs sont loguées mais ne bloquent pas le pipeline

Note : Les phases individuelles (phase1..5) appellent directement
le code legacy. Ce fichier est réservé aux helpers partagés
et aux fonctions utilitaires du pipeline existant.
"""

from __future__ import annotations

import importlib.util
import logging
import sys
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

# Racine du pipeline existant (monté comme volume Docker)
SCRAPER_ROOT = Path("/app/scraper")


def load_legacy_module(name: str, path: Path) -> Any:
    """
    Charge un module Python legacy depuis un chemin absolu.
    Isole complètement le module dans sys.modules avec un nom unique.
    """
    if not path.exists():
        raise FileNotFoundError(f"Module legacy introuvable : {path}")

    spec = importlib.util.spec_from_file_location(name, path)
    mod  = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    logger.debug(f"Module legacy chargé : {name} ← {path}")
    return mod


def purge_config_cache() -> None:
    """
    Purge les modules 'config' génériques du cache sys.modules.
    Évite les conflits entre les config.py de chaque sous-scraper.
    """
    for key in list(sys.modules.keys()):
        if key in ("config", "li_config", "fetcher", "parsers", "utils"):
            del sys.modules[key]
            logger.debug(f"Cache purgé : {key}")


def add_to_path(directory: Path) -> None:
    """Ajoute un répertoire à sys.path s'il n'y est pas déjà."""
    s = str(directory)
    if s not in sys.path:
        sys.path.insert(0, s)
        logger.debug(f"sys.path += {s}")


def get_scraper_path(relative: str) -> Path:
    """Retourne le chemin absolu d'un module scraper."""
    return SCRAPER_ROOT / relative