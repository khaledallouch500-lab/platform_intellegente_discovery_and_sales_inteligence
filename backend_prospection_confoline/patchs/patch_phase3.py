import sys
sys.path.insert(0, '.')

# Lire le fichier
with open('app/pipeline/phases/phase3_finance.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Remplacer le bloc apres tracker.record_batch
old = '''    raw["source"] = source
    tracker.record_batch(raw, source=source, method="scraping")
    logger.info(f"[Phase 3] ✅ siren={raw.get('siren')} revenue={raw.get('financials', {}).get('revenue') if raw.get('financials') else None}")
    return raw'''

new = '''    raw["source"] = source

    # Aplatir la structure imbriquee
    data = raw.get("data", {})
    identite  = data.get("identite", {})  or {}
    activite  = data.get("activite", {})  or {}
    effectif  = data.get("effectif", {})  or {}
    finances  = data.get("finances", {})  or {}
    dirigeants = data.get("dirigeants", []) or []

    derniere = finances.get("derniere_annee")
    histo    = finances.get("historique", {})
    fin_year = histo.get(derniere, {}) if derniere else {}

    flat = {
        "company_name" : identite.get("company_name"),
        "siren"        : identite.get("siren"),
        "siret"        : identite.get("siret"),
        "vat_number"   : identite.get("vat_number"),
        "legal_form"   : identite.get("legal_form"),
        "capital"      : identite.get("capital_raw"),
        "naf_code"     : identite.get("naf_code"),
        "sector"       : activite.get("secteur"),
        "creation_year": activite.get("creation_year"),
        "employees_min": effectif.get("min"),
        "employees_max": effectif.get("max"),
        "employees_label": effectif.get("label"),
        "executives"   : dirigeants,
        "revenue"      : fin_year.get("ca", {}).get("value") if fin_year else None,
        "ebitda"       : fin_year.get("ebitda", {}).get("value") if fin_year else None,
        "equity"       : fin_year.get("capitaux_propres", {}).get("value") if fin_year else None,
        "debt"         : fin_year.get("dettes_financieres", {}).get("value") if fin_year else None,
        "finance_year" : derniere,
        "finance_history": histo,
        "source"       : source,
    }

    tracker.record_batch(flat, source=source, method="scraping")
    logger.info(f"[Phase 3] ✅ siren={flat.get('siren')} revenue={flat.get('revenue')}")
    return flat'''

if old in content:
    content = content.replace(old, new)
    with open('app/pipeline/phases/phase3_finance.py', 'w', encoding='utf-8') as f:
        f.write(content)
    print('✅ phase3_finance.py patché avec succès')
else:
    print('❌ Bloc non trouvé — affiche le contenu pour debug')
