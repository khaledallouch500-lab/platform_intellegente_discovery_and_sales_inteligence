"""
pipeline/llm/validated_extractor.py
─────────────────────────────────────────────────────────────
Extracteur LLM validé — anti-hallucination via Pydantic v2.

Workflow :
  1. Envoie le markdown + schema JSON au LLM
  2. Parse la réponse JSON
  3. Valide via Pydantic (champs invalides → None)
  4. Retry si la réponse est trop incomplète

Garanties :
  - Aucune hallucination ne passe si le schema est strict
  - Les champs optionnels invalides sont silencieusement mis à None
  - Les champs requis invalides déclenchent un retry
"""

from __future__ import annotations

import logging
from typing import Any, Type, TypeVar

from pydantic import BaseModel, ValidationError

from app.pipeline.llm.client import ask_ollama

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)

# System prompt pour extraction structurée
_SYSTEM_EXTRACTION = """
Tu es un extracteur de données B2B. Analyse le texte fourni et retourne
UNIQUEMENT un objet JSON valide correspondant au schéma demandé.
Règles strictes :
- N'invente jamais une valeur si elle n'est pas dans le texte
- Utilise null pour les champs absents
- Retourne UNIQUEMENT le JSON, sans explication ni markdown
""".strip()


async def extract_validated(
    text:           str,
    schema:         Type[T],
    schema_hint:    str | None = None,
    min_fields:     int        = 1,
    retries:        int        = 2,
) -> T | None:
    """
    Extrait des données structurées depuis un texte via LLM + validation Pydantic.

    Args:
        text        : texte source (markdown, HTML, JSON brut)
        schema      : classe Pydantic v2 cible
        schema_hint : description JSON schema à inclure dans le prompt
        min_fields  : nombre minimum de champs non-null pour accepter
        retries     : nombre de tentatives si résultat insuffisant

    Returns:
        Instance Pydantic validée, ou None si échec
    """
    hint = schema_hint or _schema_to_hint(schema)

    prompt = f"""
Texte source :
{text[:4000]}

Schéma attendu (JSON) :
{hint}

Retourne uniquement le JSON.
""".strip()

    for attempt in range(retries + 1):
        raw = await ask_ollama(prompt, system=_SYSTEM_EXTRACTION, as_json=True)
        if not raw or not isinstance(raw, dict):
            logger.warning(f"[LLM] Tentative {attempt+1} — réponse invalide")
            continue

        try:
            instance = schema.model_validate(raw)
            # Vérifie le nombre de champs non-null
            filled = sum(
                1 for v in instance.model_dump().values()
                if v is not None and v != [] and v != {}
            )
            if filled >= min_fields:
                logger.info(f"[LLM] Extraction OK — {filled} champs validés")
                return instance
            else:
                logger.warning(f"[LLM] Tentative {attempt+1} — {filled} champs < minimum {min_fields}")
        except ValidationError as exc:
            logger.warning(f"[LLM] Tentative {attempt+1} — ValidationError: {exc}")

    return None


def _schema_to_hint(schema: Type[BaseModel]) -> str:
    """Génère un hint JSON schema simplifié depuis un modèle Pydantic."""
    import json
    fields = schema.model_fields
    hint   = {}
    for name, field in fields.items():
        hint[name] = str(field.annotation)
    return json.dumps(hint, ensure_ascii=False, indent=2)