"""
navigation/ — Module de scoring sémantique des liens internes

Pipeline actif :
  llm_scorer.py    — scorer principal (Ollama / Mistral)
  link_extractor.py — extraction et pré-filtrage des liens
  categories.py    — définition des 7 catégories B2B

link_scorer.py est conservé pour les tests uniquement.
Il ne doit PAS être utilisé en production (requiert SentenceTransformer).

Usage :
    from navigation import LLMScorer, extract_links, scored_links_to_rich_dict

    scorer  = LLMScorer()
    links   = extract_links(markdown, base_url="https://acme.com")
    results = scorer.score_links(links)
    nav     = scored_links_to_rich_dict(results)
"""

from navigation.link_extractor import extract_links, extract_links_from_bundle, ExtractedLink
from navigation.llm_scorer     import LLMScorer, scored_links_to_dict, scored_links_to_rich_dict
from navigation.categories     import CATEGORIES, CATEGORIES_BY_NAME

__all__ = [
    "extract_links",
    "extract_links_from_bundle",
    "ExtractedLink",
    "LLMScorer",
    "scored_links_to_dict",
    "scored_links_to_rich_dict",
    "CATEGORIES",
    "CATEGORIES_BY_NAME",
]