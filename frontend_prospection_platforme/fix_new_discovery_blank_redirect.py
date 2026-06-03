from pathlib import Path
import re

path = Path("src/pages/NewDiscoveryMission.tsx")
text = path.read_text(encoding="utf-8")

# 1) Supprimer la redirection automatique après la fin du job
old_blocks = [
'''      if (resultCompanyId) {
        setReportId(String(resultCompanyId));

        // For the PFE demo, keep the completed card visible.
        // The user clicks "Ouvrir le rapport entreprise" to open the prepared Docusign report.
        if (!isDocusignDemo) {
          navigate(`/company/${resultCompanyId}/report`);
          return;
        }
      }
''',
'''      if (resultCompanyId) {
        setReportId(String(resultCompanyId));
        navigate(`/company/${resultCompanyId}/report`);
        return;
      }
'''
]

new_block = '''      if (resultCompanyId) {
        setReportId(String(resultCompanyId));
        // Ne pas rediriger automatiquement après la fin de Discovery.
        // On garde la carte "Discovery terminée" visible.
        // Le rapport s'ouvre seulement quand l'utilisateur clique sur le bouton.
      }
'''

for old in old_blocks:
    text = text.replace(old, new_block)

# 2) Sécuriser le bouton rapport pour Docusign
old_handle = '''const handleOpenReport = () => {
  if (!reportId) {
    alert("Rapport indisponible : aucun company_id n'a été retourné par le job de discovery.");
    return;
  }

  navigate(`/company/${reportId}/report`);
};
'''

new_handle = '''const handleOpenReport = () => {
  const isDocusignDemo =
    String(urlInput || "").toLowerCase().includes("docusign") ||
    String(companyName || "").toLowerCase().includes("docusign") ||
    String(job?.result?.company || "").toLowerCase().includes("docusign");

  const targetId = isDocusignDemo
    ? DOCUSIGN_DEMO_COMPANY_ID
    : reportId;

  if (!targetId) {
    alert("Rapport indisponible : aucun company_id n'a été retourné par le job de discovery.");
    return;
  }

  navigate(`/company/${targetId}/report`);
};
'''

if old_handle in text:
    text = text.replace(old_handle, new_handle)
else:
    print("WARNING: handleOpenReport exact non trouvé. Vérifie manuellement.")

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: plus de redirection automatique vers page blanche après Discovery.")
