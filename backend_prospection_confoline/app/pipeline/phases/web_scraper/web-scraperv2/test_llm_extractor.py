"""
Test Phase 6 — LLM Extractor (schema ouvert)
=============================================
Usage :
    python test_llm_extractor.py
    python test_llm_extractor.py --file output/json/www_vermeg_com_v3.json
    python test_llm_extractor.py --file output/json/www_biat_com_tn_v3.json
"""
import sys
import argparse
import json
import logging
from pathlib import Path

sys.path.insert(0, ".")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

from extraction.llm_extractor import extract_null_fields

# ── Arguments ──────────────────────────────────────────────────────────────────
parser = argparse.ArgumentParser()
parser.add_argument(
    "--file", "-f",
    default="output/json/www_vermeg_com_v3.json",
    help="Chemin vers le fichier v3.json à enrichir"
)
args = parser.parse_args()

input_path = Path(args.file)
if not input_path.exists():
    print(f"❌ Fichier introuvable : {input_path}")
    sys.exit(1)

# ── Chargement ─────────────────────────────────────────────────────────────────
with open(input_path, encoding="utf-8") as f:
    company = json.load(f)

company_name = company.get("company_name") or company.get("url", input_path.stem)

# Champs internes — non affichés
INTERNAL = {"url", "scraped_at", "raw_markdown",
            "welcome_data", "secondary_pages", "secondary_data"}

print()
print("=" * 60)
print(f"Extraction LLM : {company_name}")
print("=" * 60)

# ── Champs null avant LLM ──────────────────────────────────────────────────────
null_before = [k for k, v in company.items()
               if v is None and k not in INTERNAL]
filled_before = {k: v for k, v in company.items()
                 if v is not None and k not in INTERNAL}

print(f"\nChamps déjà remplis ({len(filled_before)}) :")
for k, v in filled_before.items():
    display = str(v)[:70] + ("..." if len(str(v)) > 70 else "")
    print(f"  ✅ {k}: {display}")

print(f"\nChamps null avant LLM ({len(null_before)}) :")
for k in null_before:
    print(f"  ○ {k}: null")

# ── Phase 6 ────────────────────────────────────────────────────────────────────
print("\n" + "─" * 60)
print("Phase 6 — Extraction LLM (schema ouvert)...")
print("─" * 60 + "\n")

company = extract_null_fields(company)

# ── Résultats ──────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print("Résultats après LLM :")
print("=" * 60)

# Séparer : champs connus null qui sont maintenant remplis
newly_filled = []
still_null   = []
new_fields   = []

all_keys = [k for k in company if k not in INTERNAL]

for k in all_keys:
    v = company[k]
    if k in null_before:
        if v is not None:
            newly_filled.append(k)
        else:
            still_null.append(k)
    elif k not in filled_before and v is not None:
        new_fields.append(k)   # champ nouveau découvert par le LLM

if newly_filled:
    print(f"\n✅ Champs null → remplis par LLM ({len(newly_filled)}) :")
    for k in newly_filled:
        v = company[k]
        if isinstance(v, list):
            print(f"  [{k}] ({len(v)}) : {v[:2]}{'...' if len(v) > 2 else ''}")
        elif isinstance(v, dict):
            print(f"  [{k}] : {str(v)[:80]}")
        else:
            print(f"  [{k}] : {str(v)[:80]}")

if new_fields:
    print(f"\n🆕 Nouveaux champs découverts par LLM ({len(new_fields)}) :")
    for k in new_fields:
        v = company[k]
        if isinstance(v, list):
            print(f"  [{k}] ({len(v)}) : {v[:2]}{'...' if len(v) > 2 else ''}")
        elif isinstance(v, dict):
            print(f"  [{k}] : {str(v)[:80]}")
        else:
            print(f"  [{k}] : {str(v)[:80]}")

if still_null:
    print(f"\n⚪ Toujours null ({len(still_null)}) :")
    for k in still_null:
        print(f"  {k}: null")

# ── Sauvegarde v4 ──────────────────────────────────────────────────────────────
stem    = input_path.stem.replace("_v3", "").replace("_v2", "").replace("_v1", "")
out_path = input_path.parent / f"{stem}_v4.json"

with open(out_path, "w", encoding="utf-8") as f:
    json.dump(company, f, indent=4, ensure_ascii=False)

print(f"\nSauvegardé : {out_path}")
