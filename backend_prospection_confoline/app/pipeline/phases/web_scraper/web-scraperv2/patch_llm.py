import re

path = r"extraction\llm_extractor.py"
src = open(path, encoding="utf-8-sig").read()

# ── Fix 1 : prompt clients ───────────────────────────────────────────
src = src.replace(
    'Extrais la liste des noms de clients ou r\u00e9f\u00e9rences mentionn\u00e9s.\n\nR\u00c8GLES : Noms d\'entreprises/organisations uniquement. Omets si absent.',
    'Extrais UNIQUEMENT les noms d\'entreprises clientes.\n\nREGLES STRICTES :\n- Retourne UNIQUEMENT des noms d\'entreprises (ex: "Airbus", "BNP Paribas", "NASA")\n- INTERDIT : titres de case studies, descriptions longues\n- INTERDIT : boutons UI ("Play video", "Pause", "Watch now")\n- INTERDIT : hash ou codes techniques\n- INTERDIT : phrases descriptives - garde seulement le nom\n- Maximum 3 mots par nom de client\n- Omets si absent'
)
print("Fix 1 clients prompt OK" if "Maximum 3 mots" in src else "Fix 1 NON APPLIQUE")

# ── Fix 2 : prompt services ──────────────────────────────────────────
src = src.replace(
    '- INTERDIT dans "services" : t\u00e9l\u00e9phones, emails, URLs, boutons CTA,\n  noms de navigation (Accueil, Contact, \u00c0 propos).',
    '- INTERDIT dans "services" : phrases completes, slogans marketing,\n  valeurs entreprise ("People-First", "Future-Proof", "World-Class"),\n  telephones, emails, URLs, boutons CTA, navigation.\n- Maximum 60 caracteres par service.'
)
print("Fix 2 services prompt OK" if "Maximum 60" in src else "Fix 2 NON APPLIQUE")

# ── Fix 3 : filtre clean_result ──────────────────────────────────────
old = '    # Rejeter technologies qui sont des phrases (>30 chars = pas une tech)'
new = '''    # Filtre universel clients
    clients = result.get("clients")
    if clients and isinstance(clients, list):
        _HEX_HASH   = re.compile(r"^[0-9a-f]{10,}$", re.IGNORECASE)
        _CASE_STUDY = re.compile(r"[:—–]")
        _UI_BUTTON  = re.compile(
            r"^(?:pause|play|stop|next|prev|previous|close|open|"
            r"watch|view|click|see|read|download|get|try|start|"
            r"video|audio|image|photo|slide)\\b", re.IGNORECASE
        )
        _DESCRIPTION = re.compile(
            r"\\b(?:powered by|driving|reseller of|enabling|helping|"
            r"provides?|delivers?|offering|solution for|platform for)\\b",
            re.IGNORECASE
        )
        _GENERIC = {"teamwork","team","office","group","company",
                    "nyc office","team building","beach","people"}
        clean_clients = []
        for c in clients:
            if not isinstance(c, str):
                continue
            c = c.strip()
            if _HEX_HASH.match(c):
                continue
            if _CASE_STUDY.search(c):
                c = re.split(r"[:—–]", c)[0].strip()
                if len(c) < 3:
                    continue
            if _UI_BUTTON.match(c):
                continue
            if _DESCRIPTION.search(c):
                continue
            if len(c) > 50:
                continue
            if c.lower() in _GENERIC:
                continue
            clean_clients.append(c)
        result["clients"] = clean_clients if clean_clients else None

    # Filtre universel services
    services = result.get("services")
    if services and isinstance(services, list):
        _SLOGAN = re.compile(
            r"^(?:future[- ]proof|people[- ]first|customer[- ]centric|"
            r"end[- ]to[- ]end|best[- ]in[- ]class|world[- ]class|"
            r"cutting[- ]edge|state[- ]of[- ]the[- ]art)",
            re.IGNORECASE
        )
        clean_services = []
        for s in services:
            if not isinstance(s, str):
                continue
            s = s.strip()
            if s.endswith(".") and len(s) > 40:
                continue
            if _SLOGAN.match(s):
                continue
            if len(s) > 70:
                continue
            clean_services.append(s)
        result["services"] = clean_services if clean_services else None

    # Rejeter technologies qui sont des phrases (>30 chars = pas une tech)'''

if old in src:
    src = src.replace(old, new)
    print("Fix 3 clean_result OK")
else:
    print("Fix 3 NON TROUVE")

open(path, "w", encoding="utf-8").write(src)

# ── Vérification syntaxe ─────────────────────────────────────────────
import ast, sys
try:
    ast.parse(open(path, encoding="utf-8").read())
    print("Syntaxe Python OK")
except SyntaxError as e:
    print(f"ERREUR syntaxe : {e}")
    sys.exit(1)
