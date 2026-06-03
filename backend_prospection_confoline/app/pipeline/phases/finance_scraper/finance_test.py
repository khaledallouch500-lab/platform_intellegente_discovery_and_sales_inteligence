"""
finance_test.py — Script de test finance
=========================================
Règle unique : France → Pappers, sinon → Yahoo.
Cette règle s'applique partout : --auto, --batch, mode interactif.

Modes :
  --auto    (défaut) : applique la règle France/Yahoo automatiquement
  --pappers : force Pappers peu importe le pays
  --yahoo   : force Yahoo peu importe le pays
  --batch   : traite un fichier JSON avec la règle auto

Usage :
  python finance_test.py --name "Danone" --address "Paris 75009" --country "France"
  python finance_test.py --name "Apple"  --url "https://www.apple.com" --country "United States"
  python finance_test.py --pappers --name "Capgemini" --address "Paris"
  python finance_test.py --yahoo   --name "Microsoft" --url "https://www.microsoft.com" --country "United States"
  python finance_test.py --batch test_companies.json
  python finance_test.py --check
"""

import asyncio
import argparse
import json
import os
import sys
import time
import logging
from datetime import datetime
from pathlib import Path

os.environ["PYTHONUNBUFFERED"] = "1"
try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT = Path(__file__).parent
sys.path.insert(0, str(ROOT))  # finance config DOIT etre premier

OUTPUT_DIR = ROOT / "finance_test_output"
OUTPUT_DIR.mkdir(exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler(OUTPUT_DIR / "finance_test.log", encoding="utf-8"),
    ],
    force=True,
)
logger = logging.getLogger(__name__)

# ── Constantes ────────────────────────────────────────────────────
FRANCE_VARIANTS = {
    "france", "fr", "french", "française",
    "francaise", "france metropolitaine"
}
MIN_SCORE_PAPPERS = 0.50  # normalisé 0.0–1.0
MIN_SCORE_YAHOO   = 0.35  # 0.0–1.0


def is_france(country: str) -> bool:
    return (country or "").strip().lower() in FRANCE_VARIANTS


# ════════════════════════════════════════════════════════════════
# RÈGLE CENTRALE — décide quelle source utiliser
# ════════════════════════════════════════════════════════════════

async def enrich_one(name: str, address: str = None, country: str = "",
                     url: str = "", founded: int = None,
                     force: str = None) -> dict:
    """
    Point d'entrée unique.
    force = None  → applique la règle France/Yahoo
    force = 'pappers' → Pappers peu importe le pays
    force = 'yahoo'   → Yahoo peu importe le pays
    Retourne toujours un dict avec source, data, error.
    """
    result = {
        "name":    name,
        "country": country,
        "source":  None,
        "data":    None,
        "error":   None,
        "_at":     datetime.now().isoformat(),
    }

    # Décider la source
    if force == "pappers":
        use_pappers = True
    elif force == "yahoo":
        use_pappers = False
    else:
        use_pappers = is_france(country)  # ← LA RÈGLE

    source_label = "Pappers" if use_pappers else "Yahoo Finance"
    print(f"\n  🗺  Pays : {country or '?'}  →  {source_label}")

    if use_pappers:
        r = await test_pappers(name, address, founded)
        result["source"] = "pappers"
        result["data"]   = r.get("processed")
        result["error"]  = r.get("error")
        result["_raw_path"] = r.get("raw_path")
    else:
        r = test_yahoo(url, name, country, address or "")
        result["source"] = "yahoo"
        result["data"]   = r.get("data")
        result["error"]  = r.get("error")

    return result


# ════════════════════════════════════════════════════════════════
# CHECK DÉPENDANCES
# ════════════════════════════════════════════════════════════════

def check_deps() -> bool:
    print("\n" + "═" * 60)
    print("  VÉRIFICATION DES DÉPENDANCES")
    print("═" * 60)
    ok = True
    for module, cmd in [
        ("crawl4ai", "pip install crawl4ai"),
        ("bs4",      "pip install beautifulsoup4"),
        ("requests", "pip install requests"),
        ("yfinance", "pip install yfinance"),
    ]:
        try:
            __import__(module)
            print(f"  ✅ {module}")
        except ImportError:
            print(f"  ❌ {module:<15} → {cmd}")
            ok = False

    print()
    for fname in ["pappers_scraper.py", "pappers_processing.py", "yahoo_api.py", "config.py"]:
        p = ROOT / fname
        print(f"  {'✅' if p.exists() else '❌'} {fname}")
        if not p.exists():
            ok = False

    print()
    print("  ✅ Tout OK" if ok else "  ❌ Problèmes détectés")
    print("═" * 60 + "\n")
    return ok


# ════════════════════════════════════════════════════════════════
# TEST PAPPERS
# ════════════════════════════════════════════════════════════════

async def test_pappers(name: str, address: str = None, founded_year: int = None) -> dict:
    print("\n" + "═" * 60)
    print(f"  🏢  PAPPERS — {name}")
    if address:      print(f"  📍  {address}")
    if founded_year: print(f"  📅  Fondée en {founded_year}")
    print("═" * 60)

    result = {"source": "pappers", "raw_path": None, "processed": None, "error": None}
    start  = time.time()

    print("\n  [1/3] Import modules...", flush=True)
    try:
        import sys as _sys
        from pathlib import Path as _Path
        _fin = str(_Path(__file__).parent)
        if _fin not in _sys.path:
            _sys.path.insert(0, _fin)
        for _m in list(_sys.modules.keys()):
            if _m in ('config', 'li_config'):
                del _sys.modules[_m]

        from pappers_scraper    import scrape_company
        from pappers_processing import process
        print("  [1/3] ✅", flush=True)
    except ImportError as e:
        print(f"\n  ❌ Import échoué : {e}", flush=True)
        result["error"] = f"ImportError: {e}"
        return result

    print(f"\n  [2/3] Scrape Pappers.fr...", flush=True)
    try:
        raw_path = await scrape_company(company_name=name, address=address, max_results=5)
    except Exception as e:
        import traceback; traceback.print_exc()
        result["error"] = f"{type(e).__name__}: {e}"
        result["_elapsed_s"] = round(time.time() - start, 1)
        _save_result(result, f"pappers_{name}")
        return result

    if not raw_path:
        print("\n  ⚠️  Aucun résultat Pappers", flush=True)
        result["error"] = "no_results"
        result["_elapsed_s"] = round(time.time() - start, 1)
        _save_result(result, f"pappers_{name}")
        return result

    result["raw_path"] = str(raw_path)
    print(f"  [2/3] ✅ {Path(raw_path).name}", flush=True)

    print(f"\n  [3/3] Processing...", flush=True)
    try:
        raw_data = json.loads(Path(raw_path).read_text(encoding="utf-8"))
        if founded_year:
            identite = raw_data.get("identite", {})
            if not identite.get("creation_raw"):
                identite["creation_raw"] = str(founded_year)
                raw_data["identite"] = identite
        processed = process(raw_data)
        result["processed"] = processed
        print(f"  [3/3] ✅", flush=True)
    except Exception as e:
        import traceback; traceback.print_exc()
        result["error"] = f"processing: {type(e).__name__}: {e}"

    result["_elapsed_s"] = round(time.time() - start, 1)
    _print_pappers_result(result)
    saved = _save_result(result, f"pappers_{name}")
    print(f"\n  💾 → {saved.name}", flush=True)
    return result


def _print_pappers_result(result: dict):
    processed = result.get("processed") or {}
    elapsed   = result.get("_elapsed_s", "?")
    error     = result.get("error")

    print(f"\n{'─' * 60}")
    print(f"  📊  RÉSULTAT PAPPERS  ({elapsed}s)")
    print(f"{'─' * 60}")

    if error:
        print(f"  ❌  {error}")
        print(f"{'─' * 60}\n")
        return

    meta     = processed.get("_meta", {})
    identite = processed.get("identite", {})
    activite = processed.get("activite", {})
    effectif = processed.get("effectif", {})
    dirs     = processed.get("dirigeants", [])
    finances = processed.get("finances", {})

    ms = meta.get("match_score")
    if ms is not None:
        ms_norm = round(ms / 100, 3)
        print(f"  🔗  Match : {ms_norm} ({ms}/100)  {meta.get('match_level', '')}")

    print(f"\n  Nom      : {identite.get('company_name') or '—'}")
    print(f"  SIREN    : {identite.get('siren') or '—'}")
    print(f"  SIRET    : {identite.get('siret') or '—'}")
    print(f"  TVA      : {identite.get('vat_number') or '—'}")
    print(f"  Forme    : {identite.get('legal_form') or '—'}")
    print(f"  NAF      : {identite.get('naf_code') or '—'}")
    print(f"  Capital  : {identite.get('capital_raw') or '—'}")
    print(f"  Création : {activite.get('creation_year') or '—'}")
    print(f"  Secteur  : {activite.get('secteur') or '—'}")
    print(f"  Effectif : {effectif.get('raw') or '—'} [{effectif.get('label') or '—'}]")

    if dirs:
        print(f"\n  👔  Dirigeants ({len(dirs)}) :")
        for d in dirs[:5]:
            print(f"  • {d.get('nom')} — {d.get('titre')}")

    hist     = finances.get("historique", {})
    source   = finances.get("source", "—")
    derniere = finances.get("derniere_annee")
    if hist and derniere:
        e = hist[derniere]
        print(f"\n  💶  Finances brutes {derniere} (source: {source})")
        for champ, val in e.items():
            if isinstance(val, dict) and "value" in val:
                print(f"       {champ}: {val['value']} EUR")
            elif val is not None:
                print(f"       {champ}: {val}")

    print(f"{'─' * 60}\n")


# ════════════════════════════════════════════════════════════════
# TEST YAHOO
# ════════════════════════════════════════════════════════════════

def test_yahoo(url: str, name: str = "", country: str = "", address: str = "") -> dict:
    print("\n" + "═" * 60)
    print(f"  📈  YAHOO — {name or url}")
    if country: print(f"  🌍  {country}")
    print("═" * 60)

    result = {"source": "yahoo", "data": None, "error": None}
    start  = time.time()

    print("\n  [1/2] Import yahoo_api...", flush=True)
    try:
        from yahoo_api import find_ticker
        print("  [1/2] ✅", flush=True)
    except ImportError as e:
        print(f"\n  ❌ Import échoué : {e}", flush=True)
        result["error"] = f"ImportError: {e}"
        return result

    print(f"\n  [2/2] Recherche Yahoo Finance...", flush=True)
    try:
        data = find_ticker(
            website_url=url,
            company_name=name,
            country=country,
            address=address,
        )
        result["data"] = data
        result["_elapsed_s"] = round(time.time() - start, 1)
    except Exception as e:
        import traceback; traceback.print_exc()
        result["error"] = f"{type(e).__name__}: {e}"
        result["_elapsed_s"] = round(time.time() - start, 1)
        return result

    _print_yahoo_result(result)
    saved = _save_result(result, f"yahoo_{name or url}")
    print(f"\n  💾 → {saved.name}", flush=True)
    return result


def _print_yahoo_result(result: dict):
    data    = result.get("data")
    elapsed = result.get("_elapsed_s", "?")
    error   = result.get("error")

    print(f"\n{'─' * 60}")
    print(f"  📊  RÉSULTAT YAHOO  ({elapsed}s)")
    print(f"{'─' * 60}")

    if error:
        print(f"  ❌  {error}")
        print(f"{'─' * 60}\n")
        return

    if not data:
        print(f"  ⚠️   Aucun match")
        print(f"{'─' * 60}\n")
        return

    print(f"  🔗  Match : {data.get('_match_score', 0):.2f} ({data.get('_match_method')}) — {data.get('_match_level')}")
    print(f"\n  Ticker   : {data.get('symbol') or '—'}")
    print(f"  Nom      : {data.get('longName') or data.get('longname') or '—'}")
    print(f"  Bourse   : {data.get('exchange') or '—'}")
    print(f"  Secteur  : {data.get('sector') or '—'}")
    print(f"  Pays     : {data.get('country') or '—'}")
    print(f"  Employés : {data.get('fullTimeEmployees') or '—'}")

    for field in ["marketCap", "totalRevenue", "ebitda", "netIncomeToCommon",
                  "totalDebt", "totalCash", "grossMargins", "operatingMargins",
                  "profitMargins", "revenueGrowth", "debtToEquity"]:
        val = data.get(field)
        if val is not None:
            print(f"  {field}: {val}")

    desc = data.get("longBusinessSummary", "")
    if desc:
        print(f"\n  📝  {desc[:200]}...")

    print(f"{'─' * 60}\n")


# ════════════════════════════════════════════════════════════════
# SAUVEGARDE
# ════════════════════════════════════════════════════════════════

def _save_result(result: dict, label: str) -> Path:
    slug = "".join(c if c.isalnum() or c in "-_" else "_" for c in label.lower())[:40]
    ts   = datetime.now().strftime("%Y%m%d_%H%M%S")
    path = OUTPUT_DIR / f"{slug}_{ts}.json"
    path.write_text(
        json.dumps(result, indent=2, ensure_ascii=False, default=str),
        encoding="utf-8",
    )
    return path


# ════════════════════════════════════════════════════════════════
# MODE BATCH
# ════════════════════════════════════════════════════════════════

async def run_batch(batch_path: str, force: str = None):
    path = Path(batch_path)
    if not path.exists():
        print(f"❌ Fichier introuvable : {batch_path}")
        sys.exit(1)

    companies = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(companies, dict):
        companies = [companies]

    total = len(companies)
    mode_label = force or "auto (France→Pappers, autres→Yahoo)"
    print(f"\n  🗂  Batch : {total} entreprise(s) — {mode_label}\n")

    stats   = {"pappers_ok": 0, "yahoo_ok": 0, "no_match": 0, "error": 0}
    results = []

    for i, c in enumerate(companies, 1):
        name    = c.get("name") or c.get("company_name") or "?"
        address = c.get("address") or None
        country = (c.get("country") or "").strip()
        url     = c.get("url") or c.get("website_url") or ""
        founded = c.get("founded") or c.get("founded_year") or None

        print(f"\n{'═'*60}")
        print(f"  [{i}/{total}] {name}  ({country or 'pays inconnu'})")
        if c.get("cas"):
            print(f"  📌  {c['cas']}")
        print(f"{'═'*60}")

        r = {
            "name":    name,
            "country": country,
            "cas":     c.get("cas", ""),
            "source":  None,
            "score":   None,
            "resultat": None,
            "error":   None,
        }

        try:
            res = await enrich_one(name, address, country, url, founded, force=force)

            r["source"] = res["source"]
            r["error"]  = res["error"]

            if res["source"] == "pappers" and res["data"]:
                raw_score = res["data"].get("_meta", {}).get("match_score", 0)
                score     = round(raw_score / 100, 3)   # normalise 0-100 → 0.0-1.0
                r["score"]    = score
                r["resultat"] = "✅ ok" if score >= MIN_SCORE_PAPPERS else "⚠️ score bas"
                if r["resultat"] == "✅ ok":
                    stats["pappers_ok"] += 1
                else:
                    stats["no_match"] += 1

            elif res["source"] == "yahoo" and res["data"]:
                score = res["data"].get("_match_score", 0)
                r["score"]   = round(score, 3)
                r["resultat"] = "✅ ok" if score >= MIN_SCORE_YAHOO else "⚠️ score bas"
                if r["resultat"] == "✅ ok":
                    stats["yahoo_ok"] += 1
                else:
                    stats["no_match"] += 1

            elif res["error"]:
                r["resultat"] = "❌ erreur"
                stats["error"] += 1
            else:
                r["resultat"] = "⚠️ no_match"
                stats["no_match"] += 1

        except Exception as e:
            import traceback; traceback.print_exc()
            r["error"]    = str(e)
            r["resultat"] = "❌ erreur"
            stats["error"] += 1

        results.append(r)

    # ── Rapport ───────────────────────────────────────────────────
    ts       = datetime.now().strftime("%Y%m%d_%H%M%S")
    out_path = OUTPUT_DIR / f"batch_{ts}.json"
    out_path.write_text(
        json.dumps(results, indent=2, ensure_ascii=False, default=str),
        encoding="utf-8",
    )

    print(f"\n{'═'*60}")
    print(f"  📊  RAPPORT BATCH")
    print(f"{'═'*60}")
    print(f"  Total        : {total}")
    print(f"  ✅ Pappers OK : {stats['pappers_ok']}")
    print(f"  ✅ Yahoo OK   : {stats['yahoo_ok']}")
    print(f"  ⚠️  No match  : {stats['no_match']}")
    print(f"  ❌ Erreurs   : {stats['error']}")
    print(f"  💾 Rapport   : {out_path.name}")
    print(f"{'═'*60}\n")

    print(f"  {'Entreprise':<28} {'Pays':<14} {'Source':<10} {'Score':<8} {'Résultat'}")
    print(f"  {'─'*28} {'─'*14} {'─'*10} {'─'*8} {'─'*12}")
    for r in results:
        score_str = str(r["score"]) if r["score"] is not None else "—"
        print(f"  {r['name']:<28} {r['country']:<14} {r['source'] or '—':<10} {score_str:<8} {r['resultat'] or '—'}")
    print()


# ════════════════════════════════════════════════════════════════
# MODE INTERACTIF
# ════════════════════════════════════════════════════════════════

async def run_interactive():
    print("\n  Finance Test — Mode interactif  (Ctrl+C pour quitter)\n")
    while True:
        print("─" * 40)
        name    = input("  Nom entreprise  (obligatoire) : ").strip()
        if not name:
            print("⚠️  Obligatoire.")
            continue
        country = input("  Pays            (ex: France)  : ").strip() or ""
        url     = input("  URL site web    (optionnel)   : ").strip() or ""
        address = input("  Adresse         (optionnel)   : ").strip() or None
        founded = input("  Année création  (optionnel)   : ").strip() or None
        founded_year = int(founded) if founded and founded.isdigit() else None

        await enrich_one(name, address, country, url, founded_year)

        again = input("\nTester une autre ? (o/n) : ").strip().lower()
        if again not in ("o", "oui", "y", "yes"):
            break


# ════════════════════════════════════════════════════════════════
# MAIN
# ════════════════════════════════════════════════════════════════

async def main():
    parser = argparse.ArgumentParser(
        description="Finance Test — France→Pappers, autres→Yahoo",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Règle : France → Pappers  |  Autres pays → Yahoo  |  Pas de pays → Yahoo

Exemples :
  python finance_test.py --name "Danone" --country "France" --address "Paris 75009"
  python finance_test.py --name "Apple"  --country "United States" --url "https://www.apple.com"
  python finance_test.py --pappers --name "Capgemini" --address "Paris"
  python finance_test.py --yahoo   --name "Microsoft" --url "https://www.microsoft.com"
  python finance_test.py --batch test_companies.json
  python finance_test.py --check
        """
    )
    parser.add_argument("--pappers", action="store_true", help="Forcer Pappers")
    parser.add_argument("--yahoo",   action="store_true", help="Forcer Yahoo")
    parser.add_argument("--check",   action="store_true", help="Vérifier les dépendances")
    parser.add_argument("--batch",   type=str, default=None)
    parser.add_argument("--name",    type=str, default=None)
    parser.add_argument("--url",     type=str, default="")
    parser.add_argument("--address", type=str, default=None)
    parser.add_argument("--country", type=str, default="")
    parser.add_argument("--founded", type=int, default=None)
    args = parser.parse_args()

    print("\n" + "═" * 60)
    print("  FINANCE TEST  |  France→Pappers  |  Autres→Yahoo")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("═" * 60)

    if args.check:
        check_deps()
        return

    # Déterminer le mode forcé
    force = "pappers" if args.pappers else "yahoo" if args.yahoo else None

    if args.batch:
        await run_batch(args.batch, force=force)
        return

    if not args.name and not args.url:
        await run_interactive()
        return

    await enrich_one(
        name    = args.name or "",
        address = args.address,
        country = args.country,
        url     = args.url,
        founded = args.founded,
        force   = force,
    )


if __name__ == "__main__":
    asyncio.run(main())