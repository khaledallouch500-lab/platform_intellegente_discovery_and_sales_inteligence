"""
pipeline/quality/provenance.py
─────────────────────────────────────────────────────────────
Tracker de provenance — enregistre pour chaque champ extrait :
  - source      : web_scraper | linkedin | pappers | yahoo | trustpilot | gnews | blog
  - method      : regex | ollama | scraping | api
  - confidence  : 0.0 → 1.0
  - recorded_at : timestamp ISO

Usage :
    tracker = ProvenanceTracker(job_id="abc123")
    tracker.record("phone", "+33 1 41 49 48 48", source="web_scraper", method="regex", confidence=0.95)
    tracker.record_batch(web_dict, source="web_scraper", method="ollama")
    provenance_dict = tracker.export()
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


# ─────────────────────────────────────────────────────────────
# CONFIDENCE HINTS
# ─────────────────────────────────────────────────────────────

# Confiance par défaut selon la combinaison source/method
_DEFAULT_CONFIDENCE: dict[tuple[str, str], float] = {
    ("pappers",      "scraping"): 0.99,
    ("yahoo_finance","api"):      0.95,
    ("web_scraper",  "regex"):    0.90,
    ("linkedin",     "scraping"): 0.88,
    ("web_scraper",  "ollama"):   0.75,
    ("trustpilot",   "scraping"): 0.85,
    ("gnews",        "api"):      0.80,
    ("blog",         "scraping"): 0.70,
}

# Champs qui ne méritent pas d'être tracés (trop génériques)
_SKIP_FIELDS: set[str] = {"error", "total", "platform", "source"}


class ProvenanceTracker:
    """
    Tracker léger de provenance, un par job.
    Thread-safe en lecture ; les écritures sont séquentielles (pipeline sync).
    """

    def __init__(self, job_id: str) -> None:
        self.job_id   = job_id
        self._records: dict[str, dict] = {}

    # ─── Enregistrement individuel ─────────────────────────────

    def record(
        self,
        field:      str,
        value:      Any,
        source:     str,
        method:     str,
        confidence: float | None = None,
    ) -> None:
        """
        Enregistre la provenance d'un champ.
        Priorité : la première source gagne (pas d'écrasement).
        """
        if field in _SKIP_FIELDS:
            return
        if value is None or value == "" or value == [] or value == {}:
            return
        if field in self._records:
            return  # déjà tracé — première source prioritaire

        if confidence is None:
            confidence = _DEFAULT_CONFIDENCE.get((source, method), 0.70)

        self._records[field] = {
            "source":      source,
            "method":      method,
            "confidence":  round(confidence, 2),
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }

    # ─── Enregistrement batch ──────────────────────────────────

    def record_batch(
        self,
        data:       dict,
        source:     str,
        method:     str,
        confidence: float | None = None,
    ) -> None:
        """
        Enregistre tous les champs d'un dict en une fois.
        Ignore les champs déjà tracés (première source gagne).
        """
        if not isinstance(data, dict):
            return
        for field, value in data.items():
            self.record(field, value, source=source, method=method, confidence=confidence)

    # ─── Utilitaires ──────────────────────────────────────────

    def get(self, field: str) -> dict | None:
        """Retourne la provenance d'un champ spécifique."""
        return self._records.get(field)

    def confidence_for(self, field: str) -> float:
        """Retourne le niveau de confiance d'un champ (0.0 si inconnu)."""
        record = self._records.get(field)
        return record["confidence"] if record else 0.0

    def fields_by_source(self, source: str) -> list[str]:
        """Retourne la liste des champs extraits par une source donnée."""
        return [f for f, r in self._records.items() if r["source"] == source]

    def summary(self) -> dict[str, int]:
        """Résumé : nombre de champs par source."""
        counts: dict[str, int] = {}
        for r in self._records.values():
            counts[r["source"]] = counts.get(r["source"], 0) + 1
        return counts

    def export(self) -> dict[str, dict]:
        """Exporte le dict complet de provenance (pour CompanyBundle)."""
        return dict(self._records)

    def __repr__(self) -> str:
        sources = self.summary()
        total   = len(self._records)
        return f"<ProvenanceTracker job={self.job_id} fields={total} sources={sources}>"