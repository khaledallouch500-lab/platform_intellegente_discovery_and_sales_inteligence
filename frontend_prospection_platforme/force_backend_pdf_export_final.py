from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

helper = r'''
async function exportBackendProspectionPdf() {
  const companyId = window.location.pathname.match(/\/company\/([^/]+)\/report/)?.[1];

  if (!companyId) {
    alert("Export PDF impossible : company_id introuvable.");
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
    const msg = await response.text().catch(() => "");
    console.error("PDF backend error:", response.status, msg);
    alert("Erreur export PDF : le backend n'a pas généré le fichier.");
    return;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || `fiche-prospection-${companyId}.pdf`;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

'''

# Ajouter le helper après les imports
if "async function exportBackendProspectionPdf()" not in text:
    imports = list(re.finditer(r'^import .+?;\s*$', text, flags=re.MULTILINE))
    if not imports:
        raise SystemExit("Imports introuvables.")
    pos = imports[-1].end()
    text = text[:pos] + "\n" + helper + text[pos:]

# Remplacer l'impression navigateur
text = text.replace("window.print()", "exportBackendProspectionPdf()")
text = text.replace("window.print?.()", "exportBackendProspectionPdf()")

# Remplacer les appels anciens generatePdfReport(...)
text = re.sub(
    r'generatePdfReport\s*\([^)]*\)',
    'exportBackendProspectionPdf()',
    text
)

# Remplacer une fonction handleExportPdf si elle existe
text = re.sub(
    r'const\s+handleExportPdf\s*=\s*(?:async\s*)?\([^)]*\)\s*=>\s*\{[\s\S]*?\n\s*\};',
    'const handleExportPdf = async () => {\n  await exportBackendProspectionPdf();\n};',
    text
)

text = re.sub(
    r'function\s+handleExportPdf\s*\([^)]*\)\s*\{[\s\S]*?\n\s*\}',
    'async function handleExportPdf() {\n  await exportBackendProspectionPdf();\n}',
    text
)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: Export PDF forcé vers backend, window.print supprimé.")
