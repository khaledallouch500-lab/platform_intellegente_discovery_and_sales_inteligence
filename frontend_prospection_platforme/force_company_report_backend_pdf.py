from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

# 1) Supprimer les imports de l'ancien générateur frontend
text = re.sub(
    r'^import\s+(?:\{?\s*)generatePdfReport[^;]*;\s*\n',
    '',
    text,
    flags=re.MULTILINE
)

# 2) Ajouter une fonction locale generatePdfReport qui appelle le backend
helper = r'''
async function generatePdfReport(...args: any[]) {
  const pathMatch = window.location.pathname.match(/\/company\/([^/]+)\/report/);

  const firstArg = args?.[0] || {};
  const companyId =
    pathMatch?.[1] ||
    firstArg?.company_id ||
    firstArg?.id ||
    firstArg?.companyId;

  if (!companyId) {
    alert("Impossible d'exporter le PDF : company_id introuvable.");
    return;
  }

  let apiBase =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000/api/v1";

  apiBase = String(apiBase).replace(/\/$/, "");
  if (!apiBase.endsWith("/api/v1")) {
    apiBase = `${apiBase}/api/v1`;
  }

  const token =
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    "";

  const response = await fetch(`${apiBase}/discovery/${companyId}/export-pdf`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    console.error("PDF export failed:", response.status, message);
    alert("Erreur export PDF : le backend n'a pas généré le fichier.");
    return;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileNameMatch?.[1] || `fiche-prospection-${companyId}.pdf`;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

'''

if "async function generatePdfReport(...args: any[])" not in text:
    # Insérer après les imports
    matches = list(re.finditer(r'^import .+?;\s*$', text, flags=re.MULTILINE))
    if not matches:
        raise SystemExit("Imports introuvables dans CompanyReport.tsx.")
    pos = matches[-1].end()
    text = text[:pos] + "\n" + helper + "\n" + text[pos:]

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: CompanyReport utilise maintenant le PDF backend.")
