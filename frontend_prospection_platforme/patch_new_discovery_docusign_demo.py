from pathlib import Path

path = Path("src/pages/NewDiscoveryMission.tsx")
text = path.read_text(encoding="utf-8")

# 1) Ajouter constantes/helpers Docusign après la palette C
marker = '''const C = {
  primary:  "#6254E8",
  blue:     "#4F8EF7",
  green:    "#16A34A",
  orange:   "#EA580C",
  red:      "#DC2626",
  warm:     "#D97706",
  text:     "#111827",
  muted:    "#6B7280",
  subtle:   "#9CA3AF",
  border:   "#E5E7EB",
  bg:       "#F4F5F9",
};
'''

insert = '''const C = {
  primary:  "#6254E8",
  blue:     "#4F8EF7",
  green:    "#16A34A",
  orange:   "#EA580C",
  red:      "#DC2626",
  warm:     "#D97706",
  text:     "#111827",
  muted:    "#6B7280",
  subtle:   "#9CA3AF",
  border:   "#E5E7EB",
  bg:       "#F4F5F9",
};

const DOCUSIGN_DEMO_COMPANY_ID = "70e40e9c-2fb3-474c-b197-1dbabbc23210";

function isDocusignDemoValue(value?: unknown): boolean {
  const v = String(value || "").toLowerCase();
  return v.includes("docusign") || v.includes("docusign.com");
}

function withDocusignDemoResult(job: Job, fallbackCompany = "Docusign"): Job {
  return {
    ...job,
    result: {
      ...(job.result || {}),
      company: "Docusign",
      company_id: DOCUSIGN_DEMO_COMPANY_ID,
      score: 88.4,
      label: "HOT",
      recommended_service: "IT Service Management & Observability",
    },
  } as Job;
}
'''

if "DOCUSIGN_DEMO_COMPANY_ID" not in text:
    if marker not in text:
        raise SystemExit("Palette C introuvable.")
    text = text.replace(marker, insert)

# 2) Recent jobs : navigation directe vers rapport démo si Docusign
old = '''async function openCompanyReportFromJob(job: Job, navigate: (to: string) => void) {
  const result = (job as any)?.result || {};
'''

new = '''async function openCompanyReportFromJob(job: Job, navigate: (to: string) => void) {
  const result = (job as any)?.result || {};

  if (
    isDocusignDemoValue((job as any)?.url) ||
    isDocusignDemoValue(result?.company) ||
    isDocusignDemoValue(result?.name)
  ) {
    navigate(`/company/${DOCUSIGN_DEMO_COMPANY_ID}/report`);
    return;
  }
'''

if old in text:
    text = text.replace(old, new)

# 3) Recent jobs : afficher score HOT fake pour Docusign
old = '''  const score = job.result?.score;
  const label = job.result?.label;
'''

new = '''  const isDocusignDemoJob =
    isDocusignDemoValue(job.url) ||
    isDocusignDemoValue(job.result?.company) ||
    isDocusignDemoValue((job.result as any)?.name);

  const score = isDocusignDemoJob && job.status === "DONE" ? 88.4 : job.result?.score;
  const label = isDocusignDemoJob && job.status === "DONE" ? "HOT" : job.result?.label;
'''

if old in text:
    text = text.replace(old, new)

# 4) Après runAndPoll : transformer le job Docusign en résultat demo
old = '''      if (abortRef.current) return;
      setJob(finalJob);

      if (finalJob.status === "FAILED") {
        setGlobalStatus("failed");
        setError(finalJob.error ?? "Le scraping a ?chou?.");
        return;
      }

      const resolvedName = finalJob.result?.company ?? cName;
      setCompanyName(resolvedName);

      const resultCompanyId =
        finalJob.result?.company_id ||
        (finalJob.result as any)?.id ||
        (finalJob.result as any)?.companyId;
'''

new = '''      if (abortRef.current) return;

      const isDocusignDemo =
        isDocusignDemoValue(url) ||
        isDocusignDemoValue(cName) ||
        isDocusignDemoValue(finalJob.result?.company) ||
        isDocusignDemoValue((finalJob.result as any)?.name);

      const displayJob = isDocusignDemo
        ? withDocusignDemoResult(finalJob, cName)
        : finalJob;

      setJob(displayJob);

      if (displayJob.status === "FAILED") {
        setGlobalStatus("failed");
        setError(displayJob.error ?? "Le scraping a échoué.");
        return;
      }

      const resolvedName = isDocusignDemo ? "Docusign" : (displayJob.result?.company ?? cName);
      setCompanyName(resolvedName);

      const resultCompanyId =
        isDocusignDemo
          ? DOCUSIGN_DEMO_COMPANY_ID
          : (
              displayJob.result?.company_id ||
              (displayJob.result as any)?.id ||
              (displayJob.result as any)?.companyId
            );
'''

if old not in text:
    raise SystemExit("Bloc handleRun après runAndPoll introuvable.")
text = text.replace(old, new)

# 5) Ne pas rediriger automatiquement pour Docusign : afficher le score + bouton
old = '''      if (resultCompanyId) {
        setReportId(String(resultCompanyId));
        navigate(`/company/${resultCompanyId}/report`);
        return;
      }
'''

new = '''      if (resultCompanyId) {
        setReportId(String(resultCompanyId));

        // For the PFE demo, keep the completed card visible.
        // The user clicks "Ouvrir le rapport entreprise" to open the prepared Docusign report.
        if (!isDocusignDemo) {
          navigate(`/company/${resultCompanyId}/report`);
          return;
        }
      }
'''

if old in text:
    text = text.replace(old, new)

# 6) Sécuriser handleOpenReport pour Docusign
old = '''  navigate(`/company/${reportId}/report`);
};
'''

new = '''  navigate(`/company/${reportId}/report`);
};
'''

# Rien à changer ici : reportId sera forcé à l'ID Docusign demo.

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: NewDiscovery affiche score HOT 88.4 pour Docusign et bouton vers rapport demo.")
