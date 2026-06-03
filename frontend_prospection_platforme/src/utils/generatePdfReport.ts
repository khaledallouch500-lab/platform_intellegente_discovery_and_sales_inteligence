async function downloadBackendProspectionPdf(...args: any[]) {
  const currentPathCompanyId = window.location.pathname.match(/\/company\/([^/]+)\/report/)?.[1];

  const firstArg = args?.[0] || {};
  const companyId =
    currentPathCompanyId ||
    firstArg?.company_id ||
    firstArg?.companyId ||
    firstArg?.id ||
    firstArg?.company?.company_id ||
    firstArg?.report?.company_id;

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
    const message = await response.text().catch(() => "");
    console.error("Backend PDF export failed:", response.status, message);
    alert("Erreur export PDF : le backend n'a pas généré le fichier.");
    return;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || `fiche-prospection-${companyId}.pdf`;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export const generatePdfReport = downloadBackendProspectionPdf;
export default downloadBackendProspectionPdf;
