from pathlib import Path

path = Path("src/pages/NewDiscoveryMission.tsx")

if not path.exists():
    print("ERREUR: NewDiscoveryMission.tsx introuvable")
    raise SystemExit(1)

text = path.read_text(encoding="utf-8")

handle_run_start = text.find("const handleRun = async")
handle_cancel_start = text.find("const handleCancel", handle_run_start)

if handle_run_start == -1 or handle_cancel_start == -1:
    print("ERREUR: impossible de trouver handleRun / handleCancel")
    raise SystemExit(1)

handle_run = text[handle_run_start:handle_cancel_start]

bad_redirects = [
    "navigate(`/company/${resultCompanyId}/report`)",
    "navigate(`/company/${resultCompanyId}",
]

auto_redirect_bad = any(x in handle_run for x in bad_redirects)

print("Auto redirect dans handleRun :", "OUI - PROBLEME" if auto_redirect_bad else "NON - OK")
print("handleOpenReport existe :", "OUI" if "const handleOpenReport" in text else "NON")
print("DOCUSIGN_DEMO_COMPANY_ID existe :", "OUI" if "DOCUSIGN_DEMO_COMPANY_ID" in text else "NON")
print("Label corrigé :", "OUI" if "result?.label ??" in text else "NON")
