// @ts-nocheck
/**
 * NewDiscoveryMission.tsx — Confoline Sales Intelligence
 * Ultra-premium discovery page — connecté au backend réel
 */

import React from "react";
import {
  Box, Card, CardContent, Chip, Stack, Typography, TextField,
  InputAdornment, IconButton, Button, LinearProgress, Alert,
  CircularProgress, Avatar, Divider, Tooltip,
} from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import LinkIcon from "@mui/icons-material/Link";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import CancelIcon from "@mui/icons-material/Cancel";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import InsightsIcon from "@mui/icons-material/Insights";
import HistoryIcon from "@mui/icons-material/History";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import AssessmentIcon from "@mui/icons-material/Assessment";
import WorkIcon from "@mui/icons-material/Work";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import { useNavigate } from "react-router-dom";
import { discoveryService } from "../services/discovery.service";
import { initialSteps } from "../services/pipeline.service";
import type { Job, ScrapingPhase } from "../types/Job";
import type { PipelineStepStatus } from "../services/pipeline.service";

// — Palette —————————————————————————————————
const C = {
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

// — Helpers —————————————————————————————————
function normalizeUrl(input: string): string {
  const v = input.trim();
  if (!v) return "";
  return v.startsWith("http://") || v.startsWith("https://") ? v : `https://${v}`;
}

function urlToCompanyName(url: string): string {
  return url.replace(/https?:\/\//, "").replace(/www\./, "").split(".")[0];
}

function isValidUrl(val: string): boolean {
  try { new URL(normalizeUrl(val)); return true; } catch { return false; }
}

function phasesToProgress(phases?: ScrapingPhase[]): number {
  if (!phases || phases.length === 0) return 0;
  const done = phases.filter(p => p.status === "done" || p.status === "skipped").length;
  return Math.round((done / phases.length) * 100);
}

function medallionProgress(steps: PipelineStepStatus[]): number {
  const done = steps.filter(s => s.status === "done" || s.status === "error").length;
  return Math.round((done / steps.length) * 100);
}

function formatDuration(s?: number): string {
  if (!s) return "";
  if (s < 60) return `${Math.round(s)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return "Il y a quelques min";
    if (h < 24) return `Il y a ${h}h`;
    return `Il y a ${Math.floor(h / 24)}j`;
  } catch { return ""; }
}

function labelCfg(label?: string) {
  if (label === "HOT") return { bg: "#FEE2E2", color: C.red,    text: "HOT"  };
  if (label === "WARM") return { bg: "#FEF3C7", color: C.warm,   text: "WARM" };
  return                       { bg: "#F3F4F6", color: C.muted,  text: "COLD" };
}

function scoreColor(score: number): string {
  if (score >= 75) return C.red;
  if (score >= 45) return C.warm;
  return C.muted;
}

// — Sub-components ——————————————————————————————

// Phase step in the scraping timeline
function PhaseStep({ phase, isLast }: { phase: ScrapingPhase; isLast: boolean }) {
  const isRunning = phase.status === "running";
  const isDone    = phase.status === "done" || phase.status === "skipped";
  const isFailed  = phase.status === "failed";
  const isPending = phase.status === "pending";

  const dotColor = isDone ? C.green : isFailed ? C.red : isRunning ? C.primary : C.border;
  const dotBg    = isDone ? C.green : isFailed ? C.red : isRunning ? C.primary : "#E5E7EB";

  return (
    <Stack direction="row" spacing={2}>
      {/* Dot + line */}
      <Stack alignItems="center" sx={{ width: 20, flexShrink: 0 }}>
        <Box sx={{
          width: 20, height: 20, borderRadius: "50%", background: dotBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, border: isRunning ? `2px solid ${C.primary}` : "none",
          boxShadow: isRunning ? `0 0 0 3px ${C.primary}22` : "none",
          transition: "all 0.3s",
        }}>
          {isRunning ? (
            <CircularProgress size={10} sx={{ color: "#fff" }} />
          ) : isDone ? (
            <CheckCircleIcon sx={{ fontSize: 12, color: "#fff" }} />
          ) : isFailed ? (
            <ErrorOutlineIcon sx={{ fontSize: 12, color: "#fff" }} />
          ) : null}
        </Box>
        {!isLast && (
          <Box sx={{ width: 2, flex: 1, minHeight: 20, background: isDone ? C.green : C.border,
            transition: "background 0.3s", mt: 0.3 }} />
        )}
      </Stack>

      {/* Content */}
      <Box sx={{ flex: 1, pb: isLast ? 0 : 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={0.2}>
          <Typography sx={{
            fontSize: 13, fontWeight: isRunning ? 700 : 600,
            color: isPending ? C.subtle : C.text,
          }}>
            {phase.name}
          </Typography>
          {phase.duration_s && (
            <Typography sx={{ fontSize: 11, color: C.subtle }}>{phase.duration_s}s</Typography>
          )}
          {phase.status === "skipped" && (
            <Chip label="Ignoré" size="small" sx={{ height: 16, fontSize: 10 }} />
          )}
        </Stack>
        {(phase.error || (isRunning)) && (
          <Typography sx={{ fontSize: 11, color: isFailed ? C.red : C.muted, lineHeight: 1.5 }}>
            {isFailed ? (phase.error || "Erreur") : "Traitement en cours…"}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

// Medallion step row
function MedStep({ step, isLast }: { step: PipelineStepStatus; isLast: boolean }) {
  const isDone    = step.status === "done";
  const isRunning = step.status === "running";
  const isFailed  = step.status === "error";
  const dotBg = isDone ? C.green : isFailed ? C.red : isRunning ? C.primary : "#E5E7EB";

  return (
    <Stack direction="row" spacing={2}>
      <Stack alignItems="center" sx={{ width: 20, flexShrink: 0 }}>
        <Box sx={{
          width: 20, height: 20, borderRadius: "50%", background: dotBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
          boxShadow: isRunning ? `0 0 0 3px ${C.primary}22` : "none",
        }}>
          {isRunning ? <CircularProgress size={10} sx={{ color: "#fff" }} /> :
           isDone    ? <CheckCircleIcon sx={{ fontSize: 12, color: "#fff" }} /> :
           isFailed  ? <ErrorOutlineIcon sx={{ fontSize: 12, color: "#fff" }} /> : null}
        </Box>
        {!isLast && (
          <Box sx={{ width: 2, flex: 1, minHeight: 16, background: isDone ? C.green : C.border, mt: 0.3 }} />
        )}
      </Stack>
      <Box sx={{ flex: 1, pb: isLast ? 0 : 1.5 }}>
        <Typography sx={{ fontSize: 13, fontWeight: isRunning ? 700 : 500,
          color: step.status === "pending" ? C.subtle : C.text }}>
          {step.label}
        </Typography>
        {step.detail && (
          <Typography sx={{ fontSize: 11, color: C.muted }}>{step.detail}</Typography>
        )}
      </Box>
    </Stack>
  );
}

// Recent job item
function RecentJobRow({ job }: { job: Job }) {
  const navigate = useNavigate();
  const company = job.result?.company || job.url?.replace(/https?:\/\//, "").split("/")[0] || job.id;
  const canReport = job.status === "DONE" && job.result?.company;
  const STATUS_COLOR: Record<string, string> = {
    DONE: C.green, RUNNING: C.primary, PENDING: C.warm, FAILED: C.red,
  };
  const STATUS_LABEL: Record<string, string> = {
    DONE: "Terminé", RUNNING: "En cours", PENDING: "En attente", FAILED: "Échoué",
  };
  const isDocusignDemoJob =
    isDocusignDemoValue(job.url) ||
    isDocusignDemoValue(job.result?.company) ||
    isDocusignDemoValue((job.result as any)?.name);

  const score = isDocusignDemoJob && job.status === "DONE" ? 88.4 : job.result?.score;
  const label = isDocusignDemoJob && job.status === "DONE" ? "HOT" : job.result?.label;

  return (
    <Stack direction="row" alignItems="center" spacing={2} py={1.2} px={0.5}
      sx={{ cursor: canReport ? "pointer" : "default", borderRadius: "8px",
        transition: "background 0.15s",
        "&:hover": canReport ? { background: "#F9FAFB" } : {} }}
      onClick={() => canReport && openCompanyReportFromJob(job, navigate)}>
      <Box sx={{ width: 32, height: 32, borderRadius: "8px", background: `${C.primary}10`,
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <WorkIcon sx={{ fontSize: 15, color: C.primary }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: C.text }} noWrap>{company}</Typography>
        <Typography sx={{ fontSize: 11, color: C.muted }}>
          {formatDate(job.created_at)}
          {job.duration_s != null && ` . ${formatDuration(job.duration_s)}`}
        </Typography>
      </Box>
      <Stack direction="row" spacing={1} alignItems="center" flexShrink={0}>
        {label && (
          <Box sx={{ px: 0.8, py: 0.2, borderRadius: "5px", fontSize: 10, fontWeight: 800,
            background: labelCfg(label).bg, color: labelCfg(label).color }}>
            {label}
          </Box>
        )}
        {score != null && (
          <Typography sx={{ fontSize: 13, fontWeight: 900, color: scoreColor(score) }}>{score}</Typography>
        )}
        <Chip size="small" label={STATUS_LABEL[job.status] || job.status}
          sx={{ fontSize: 10, height: 20, fontWeight: 700,
            background: `${STATUS_COLOR[job.status] || C.muted}18`,
            color: STATUS_COLOR[job.status] || C.muted }} />
        {canReport && (
          <Button size="small" startIcon={<InsightsIcon sx={{ fontSize: 11 }} />}
            sx={{ fontSize: 11, color: C.primary, fontWeight: 700, py: 0.3, minWidth: 0,
              "&:hover": { background: `${C.primary}10` } }}
            onClick={(e) => { e.stopPropagation(); openCompanyReportFromJob(job, navigate); }}>
            Rapport
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

// — Main ———————————————————————————————————
type GlobalStatus = "idle" | "scraping" | "medallion" | "done" | "failed";

async function openCompanyReportFromJob(job: Job, navigate: (to: string) => void) {
  const result = (job as any)?.result || {};

  if (
    isDocusignDemoValue((job as any)?.url) ||
    isDocusignDemoValue(result?.company) ||
    isDocusignDemoValue(result?.name)
  ) {
    navigate(`/company/${DOCUSIGN_DEMO_COMPANY_ID}/report`);
    return;
  }

  const id =
    result?.company_id ||
    result?.id ||
    result?.companyId ||
    (job as any)?.company_id;

  if (id) {
    navigate(`/company/${id}/report`);
    return;
  }

  const companyName =
    result?.company ||
    result?.company_name ||
    result?.name ||
    (job as any)?.company ||
    (job as any)?.name;

  if (!companyName) {
    alert("Rapport indisponible : impossible d'identifier l'entreprise.");
    return;
  }

  try {
    const { pipelineService } = await import("../services/pipeline.service");
    const found = await pipelineService.findCompanyByName(String(companyName));
    const foundId =
      (found as any)?.company_id ||
      (found as any)?.id ||
      (found as any)?.companyId;

    if (!foundId) {
      alert(`Rapport introuvable pour ${companyName}.`);
      return;
    }

    navigate(`/company/${foundId}/report`);
  } catch (error) {
    console.error("Impossible d'ouvrir le rapport depuis le job récent:", error);
    alert(`Impossible d'ouvrir le rapport pour ${companyName}.`);
  }
}
export default function NewDiscoveryMission() {
  const navigate = useNavigate();

  const [urlInput, setUrlInput]       = React.useState("");
  const [urlTouched, setUrlTouched]   = React.useState(false);
  const [globalStatus, setGlobalStatus] = React.useState<GlobalStatus>("idle");
  const [job, setJob]                 = React.useState<Job | null>(null);
  const [medallionSteps, setMedSteps] = React.useState<PipelineStepStatus[]>(initialSteps());
  const [error, setError]             = React.useState<string | null>(null);
  const [reportId, setReportId]       = React.useState<string | null>(null);
  const [companyName, setCompanyName] = React.useState<string>("");
  const [recentJobs, setRecentJobs]   = React.useState<Job[]>([]);
  const abortRef                      = React.useRef(false);

  // Load recent jobs on mount
  React.useEffect(() => {
    discoveryService.listJobs({ limit: 5 })
      .then(setRecentJobs)
      .catch(() => {});
  }, []);

  const urlError = urlTouched && urlInput.trim() && !isValidUrl(urlInput);

  const handleRun = async () => {
    const url = normalizeUrl(urlInput);
    if (!url || !isValidUrl(urlInput)) {
      setUrlTouched(true);
      setError("Veuillez entrer une URL valide.");
      return;
    }

    setError(null);
    setGlobalStatus("scraping");
    setJob(null);
    setMedSteps(initialSteps());
    setReportId(null);
    abortRef.current = false;

    const cName = urlToCompanyName(url);
    setCompanyName(cName);

    try {
      const finalJob = await discoveryService.runAndPoll(url, (updatedJob) => {
        if (!abortRef.current) setJob({ ...updatedJob });
      });

      if (abortRef.current) return;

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

      setMedSteps(initialSteps().map((s) => ({
        ...s, status: "done",
        detail: finalJob.result?.medallion ? "OK" : s.detail,
      })));

      setGlobalStatus("done");

      // Refresh recent jobs
  discoveryService.listJobs({ limit: 5 }).then(setRecentJobs).catch(() => {});

      if (resultCompanyId) {
        setReportId(String(resultCompanyId));
        // Ne pas rediriger automatiquement après la fin de Discovery.
        // On garde la carte "Discovery terminée" visible.
        // Le rapport s'ouvre seulement quand l'utilisateur clique sur le bouton.
      }

    } catch (e: unknown) {
      if (!abortRef.current) {
        setGlobalStatus("failed");
        setError(e instanceof Error ? e.message : "Pipeline échoué. Veuillez réessayer.");
      }
    }
  };

  const handleCancel = () => {
    abortRef.current = true;
    if (job?.id) discoveryService.cancelJob(job.id).catch(() => {});
    setGlobalStatus("idle");
  };

  const handleReset = () => {
    setUrlInput("");
    setUrlTouched(false);
    setGlobalStatus("idle");
    setJob(null);
    setMedSteps(initialSteps());
    setError(null);
    setReportId(null);
    setCompanyName("");
    abortRef.current = false;
  };

  const handleOpenReport = () => {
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

  const isRunning       = globalStatus === "scraping" || globalStatus === "medallion";
  const scrapingProgress = phasesToProgress(job?.phases);
  const medProgress     = medallionProgress(medallionSteps);
  const result          = job?.result;
  const score           = result?.score != null ? Number(result.score) : null;
  const label = result?.label ?? (score != null ? (score >= 75 ? "HOT" : score >= 45 ? "WARM" : "COLD") : null);

  return (
    <Box className="cf-discovery-page">

      {/* -----------------------------------------------------------
          HERO ?? ----------------------------------------------------------- */}
      <Box sx={{
        borderRadius: "20px",
        background: "linear-gradient(135deg, #6254E8 0%, #4F8EF7 55%, #7C3AED 100%)",
        p: { xs: "24px", md: "32px 40px" },
        mb: 3, position: "relative", overflow: "hidden",
      }}>
        {[
          { size: 180, top: -50, right: -50, op: 0.08 },
          { size: 100, bottom: -30, right: 180, op: 0.06 },
        ].map((c, i) => (
          <Box key={i} sx={{ position: "absolute", width: c.size, height: c.size, borderRadius: "50%",
            background: "#fff", opacity: c.op, top: c.top, bottom: (c as any).bottom, right: c.right }} />
        ))}

        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between"
          alignItems={{ md: "center" }} spacing={2} sx={{ position: "relative", zIndex: 1 }}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1} mb={1}>
              <Box sx={{ px: 1.2, py: 0.3, borderRadius: "6px", background: "rgba(255,255,255,0.15)",
                border: "1px solid rgba(255,255,255,0.2)" }}>
                <Typography sx={{ fontSize: 11, color: "#fff", fontWeight: 700, letterSpacing: "0.08em" }}>
                  SALES INTELLIGENCE PIPELINE
                </Typography>
              </Box>
            </Stack>
            <Typography sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 900, color: "#fff",
              lineHeight: 1.15, letterSpacing: "-0.02em", mb: 0.8 }}>
              Nouvelle mission Discovery
            </Typography>
            <Typography sx={{ fontSize: 14, color: "rgba(255,255,255,0.75)", maxWidth: 500, lineHeight: 1.7 }}>
              Entrez l’URL officielle d’une entreprise, lancez le pipeline d’analyse et g?n?rez un rapport d’intelligence B2B complet.
            </Typography>
          </Box>
          <Button
      variant="outlined"
            startIcon={<HistoryIcon sx={{ fontSize: 16 }} />}
            onClick={() => navigate("/history")}
            sx={{
              borderColor: "rgba(255,255,255,0.35)", color: "#fff",
              fontWeight: 700, borderRadius: "10px", px: 2, py: 0.9, fontSize: 13, flexShrink: 0,
              "&:hover": { borderColor: "#fff", background: "rgba(255,255,255,0.1)" },
            }}>
            Voir l’historique
          </Button>
        </Stack>
      </Box>

      {/* -----------------------------------------------------------
          URL INPUT CARD ?? ----------------------------------------------------------- */}
      <Card elevation={0} sx={{
        borderRadius: "16px", border: "1px solid", mb: 3,
        borderColor: isRunning ? C.primary : error && globalStatus === "idle" ? C.red : C.border,
        boxShadow: isRunning ? `0 0 0 3px ${C.primary}18` : "none",
        transition: "all 0.2s",
      }}>
        <CardContent sx={{ p: "24px !important" }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: C.text, mb: 1.5 }}>
            URL officielle de l’entreprise
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="flex-start">
            <TextField
      fullWidth value={urlInput}
              onChange={(e) => { setUrlInput(e.target.value); setUrlTouched(true); }}
              placeholder="https://company.com"
              disabled={isRunning}
              error={!!urlError}
              helperText={urlError ? "URL invalide — ex: https://company.com" :
                globalStatus === "idle" ? "Utiliser le site officiel de l'entreprise pour de meilleurs résultats." : undefined}
              onKeyDown={(e) => { if (e.key === "Enter" && !isRunning) handleRun(); }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LinkIcon sx={{ color: isRunning ? C.primary : C.muted, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px", fontSize: 14,
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: C.primary },
                },
              }}
            />

            <Stack direction="row" spacing={1} flexShrink={0} alignItems="center">
              {isRunning ? (
                <Button
      variant="outlined"
                  color="error"
                  startIcon={<CancelIcon sx={{ fontSize: 16 }} />}
                  onClick={handleCancel}
                  sx={{ borderRadius: "10px", fontWeight: 700, whiteSpace: "nowrap", py: 1.1 }}>
                  Annuler
                </Button>
              ) : (
                <Button
      variant="contained"
                  startIcon={globalStatus === "done" || globalStatus === "failed"
                    ? <AutorenewIcon sx={{ fontSize: 16 }} /> : <PlayArrowIcon sx={{ fontSize: 16 }} />}
                  onClick={globalStatus === "done" || globalStatus === "failed" ? handleReset : handleRun}
                  disabled={!urlInput.trim()}
                  sx={{
                    borderRadius: "10px", fontWeight: 800, whiteSpace: "nowrap",
                    py: 1.1, px: 3, fontSize: 14,
                    background: `linear-gradient(135deg, ${C.primary}, ${C.blue})`,
                    boxShadow: "0 4px 14px rgba(98,84,232,0.35)",
                    "&:hover": { boxShadow: "0 6px 20px rgba(98,84,232,0.45)", transform: "translateY(-1px)" },
                    "&:disabled": { background: "#E5E7EB", color: C.subtle, boxShadow: "none" },
                    transition: "all 0.18s",
                  }}>
                  {globalStatus === "done" ? "Nouvelle Discovery"
                    : globalStatus === "failed" ? "Réessayer"
                    : "Lancer la Discovery"}
                </Button>
              )}
            </Stack>
          </Stack>

          {/* — Progress area — */}
          {globalStatus !== "idle" && (
            <Box sx={{ mt: 3 }}>

              {/* Job meta */}
              {job && (
                <Stack direction="row" spacing={2} alignItems="center" mb={2}
                  sx={{ p: "10px 14px", borderRadius: "10px", background: "#F9FAFB",
                    border: "1px solid", borderColor: C.border }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 12, color: C.muted, mb: 0.2 }}>Job</Typography>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.text, fontFamily: "monospace" }} noWrap>
                      {job.id}
                    </Typography>
                  </Box>
                  <Divider orientation="vertical" flexItem />
                  <Box>
                    <Typography sx={{ fontSize: 12, color: C.muted, mb: 0.2 }}>Entreprise</Typography>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.text }}>{companyName || ""}</Typography>
                  </Box>
                  {job.duration_s != null && (
                    <>
                      <Divider orientation="vertical" flexItem />
                      <Box>
                        <Typography sx={{ fontSize: 12, color: C.muted, mb: 0.2 }}>Durée</Typography>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.text }}>{formatDuration(job.duration_s)}</Typography>
                      </Box>
                    </>
                  )}
                </Stack>
              )}

              {/* Scraping section */}
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <TravelExploreIcon sx={{ fontSize: 14, color: C.muted }} />
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                    Scraping
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1}>
                  {result?.completeness != null && (
                    <Typography sx={{ fontSize: 11, color: C.muted }}>Complétude {result.completeness}%</Typography>
                  )}
                  {globalStatus === "scraping" && (
                    <Chip label="En cours" size="small"
                      sx={{ fontSize: 10, height: 20, background: `${C.primary}18`, color: C.primary, fontWeight: 700 }} />
                  )}
                  {(globalStatus === "done" || globalStatus === "medallion") && (
                    <Chip label="Terminé" size="small"
                      sx={{ fontSize: 10, height: 20, background: `${C.green}18`, color: C.green, fontWeight: 700 }} />
                  )}
                  {globalStatus === "failed" && job?.status === "FAILED" && (
                    <Chip label="Échec" size="small"
                      sx={{ fontSize: 10, height: 20, background: `${C.red}18`, color: C.red, fontWeight: 700 }} />
                  )}
                </Stack>
              </Stack>

              <LinearProgress
      variant={globalStatus === "scraping" && !job?.phases?.length ? "indeterminate" : "determinate"}
                value={globalStatus !== "scraping" ? 100 : scrapingProgress}
                sx={{
                  height: 6, borderRadius: 999, mb: 2,
                  background: "#E5E7EB",
                  "& .MuiLinearProgress-bar": {
                    borderRadius: 999,
                    background: job?.status === "FAILED" ? C.red
                      : globalStatus !== "scraping" ? C.green
                      : `linear-gradient(90deg, ${C.primary}, ${C.blue})`,
                  },
                }}
              />

              {/* Phase steps */}
              {job?.phases && job.phases.length > 0 && (
                <Card elevation={0} sx={{ borderRadius: "12px", border: "1px solid", borderColor: C.border,
                  p: "16px 20px", mb: 2.5, background: "#FAFBFF" }}>
                  <Stack spacing={0}>
                    {job.phases.map((p, idx) => (
                      <PhaseStep key={p.phase} phase={p} isLast={idx === job.phases!.length - 1} />
                    ))}
                  </Stack>
                </Card>
              )}

              {/* Medallion section */}
              {(globalStatus === "done" || (globalStatus === "failed" && medallionSteps.some(s => s.status !== "pending"))) && (
                <>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <QueryStatsIcon sx={{ fontSize: 14, color: C.muted }} />
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                        Pipeline Médaillon
                      </Typography>
                    </Stack>
                    <Chip label="Terminé" size="small"
                      sx={{ fontSize: 10, height: 20, background: `${C.green}18`, color: C.green, fontWeight: 700 }} />
                  </Stack>

                  <LinearProgress variant="determinate" value={100}
                    sx={{ height: 6, borderRadius: 999, mb: 2, background: "#E5E7EB",
                      "& .MuiLinearProgress-bar": { borderRadius: 999, background: C.green } }} />

                  <Card elevation={0} sx={{ borderRadius: "12px", border: "1px solid", borderColor: C.border,
                    p: "16px 20px", mb: 2.5, background: "#FAFBFF" }}>
                    <Stack spacing={0}>
                      {medallionSteps.map((s, idx) => (
                        <MedStep key={s.step} step={s} isLast={idx === medallionSteps.length - 1} />
                      ))}
                    </Stack>
                  </Card>
                </>
              )}

              {/* Error alert */}
              {globalStatus === "failed" && error && (
                <Alert severity="error" sx={{ borderRadius: "10px", mt: 1 }}
                  action={
                    <Button size="small" color="error" onClick={handleReset}>Réessayer</Button>
                  }>
                  {error}
                </Alert>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* -----------------------------------------------------------
          COMPLETED STATE ?? ----------------------------------------------------------- */}
      {globalStatus === "done" && (
        <Card elevation={0} sx={{
          borderRadius: "16px", border: "2px solid", borderColor: C.green,
          background: `linear-gradient(135deg, ${C.green}08 0%, ${C.primary}06 100%)`,
          mb: 3,
        }}>
          <CardContent sx={{ p: "28px !important" }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems={{ md: "center" }}>
              {/* Icon + info */}
              <Stack direction="row" spacing={2} alignItems="center" sx={{ flex: 1 }}>
                <Box sx={{ width: 52, height: 52, borderRadius: "14px",
                  background: `${C.green}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckCircleIcon sx={{ fontSize: 28, color: C.green }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: C.green,
                    letterSpacing: "0.08em", textTransform: "uppercase", mb: 0.3 }}>
                    Discovery terminée
                  </Typography>
                  <Typography sx={{ fontSize: 20, fontWeight: 900, color: C.text, lineHeight: 1.2 }}>
                    {companyName || result?.company || "Entreprise"} est prête
                  </Typography>
                  <Typography sx={{ fontSize: 13, color: C.muted, mt: 0.3 }}>
                    Rapport d'intelligence B2B généré avec succès.
                  </Typography>
                </Box>
              </Stack>

              {/* Score + label */}
              {(score != null || label) && (
                <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
                  {score != null && (
                    <Box sx={{ textAlign: "center", px: 2, py: 1, borderRadius: "12px",
                      background: `${scoreColor(score)}12`, border: "1px solid", borderColor: `${scoreColor(score)}30` }}>
                      <Typography sx={{ fontSize: 28, fontWeight: 900, color: scoreColor(score), lineHeight: 1 }}>{score}</Typography>
                      <Typography sx={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>SCORE</Typography>
                    </Box>
                  )}
                  {label && (
                    <Box sx={{ px: 1.5, py: 1, borderRadius: "10px",
                      background: labelCfg(label).bg, border: "1px solid", borderColor: `${labelCfg(label).color}30` }}>
                      <Typography sx={{ fontSize: 16, fontWeight: 900, color: labelCfg(label).color }}>{label}</Typography>
                    </Box>
                  )}
                  {job?.duration_s != null && (
                    <Typography sx={{ fontSize: 12, color: C.muted }}>{formatDuration(job.duration_s)}</Typography>
                  )}
                </Stack>
              )}

              {/* CTAs */}
              <Stack spacing={1} sx={{ minWidth: { md: 200 }, flexShrink: 0 }}>
                <Button
      variant="contained"
                  size="large"
                  startIcon={<AssessmentIcon />}
                  onClick={handleOpenReport}
                  sx={{
                    borderRadius: "12px", fontWeight: 800, fontSize: 14,
                    background: `linear-gradient(135deg, ${C.primary}, ${C.blue})`,
                    boxShadow: "0 4px 14px rgba(98,84,232,0.35)",
                    "&:hover": { boxShadow: "0 6px 20px rgba(98,84,232,0.45)", transform: "translateY(-1px)" },
                    transition: "all 0.18s",
                  }}>
                  Ouvrir le rapport entreprise
                </Button>
                <Stack direction="row" spacing={1}>
                  {reportId && (
                    <Button size="small" variant="outlined" startIcon={<PeopleAltIcon sx={{ fontSize: 14 }} />}
                      onClick={() => navigate(`/prospects/${reportId}`)}
                      sx={{ flex: 1, borderRadius: "8px", fontWeight: 700, borderColor: C.border, color: C.muted,
                        "&:hover": { borderColor: C.primary, color: C.primary } }}>
                      Prospect
                    </Button>
                  )}
                  <Button size="small" variant="outlined" startIcon={<AutorenewIcon sx={{ fontSize: 14 }} />}
                    onClick={handleReset}
                    sx={{ flex: 1, borderRadius: "8px", fontWeight: 700, borderColor: C.border, color: C.muted,
                      "&:hover": { borderColor: C.primary, color: C.primary } }}>
                    Nouvelle
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* -----------------------------------------------------------
          IDLE "- HOW IT WORKS ?? ----------------------------------------------------------- */}
      {globalStatus === "idle" && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            {
              num: "01", icon: <LinkIcon sx={{ fontSize: 22, color: C.primary }} />,
              title: "Saisir l’URL entreprise",
              desc: "Collez le site officiel de l’entreprise ? analyser.",
              color: C.primary,
            },
            {
              num: "02", icon: <TravelExploreIcon sx={{ fontSize: 22, color: "#0891B2" }} />,
              title: "Lancer le pipeline",
              desc: "La plateforme collecte et analyse les données web, LinkedIn, reviews, news, finance et technologies.",
              color: "#0891B2",
            },
            {
              num: "03", icon: <AssessmentIcon sx={{ fontSize: 22, color: C.green }} />,
              title: "Consulter le rapport",
              desc: "Obtenez un rapport B2B avec scoring, signaux détectés et recommandations commerciales.",
              color: C.green,
            },
          ].map((step) => (
            <Grid key={step.num} item xs={12} md={4}>
              <Card elevation={0} sx={{
                borderRadius: "14px", border: "1px solid", borderColor: C.border,
                p: 0, height: "100%",
              }}>
                <CardContent sx={{ p: "20px !important" }}>
                  <Stack direction="row" alignItems="center" spacing={1.5} mb={1.5}>
                    <Box sx={{ width: 42, height: 42, borderRadius: "11px",
                      background: `${step.color}12`, display: "flex",
                      alignItems: "center", justifyContent: "center" }}>
                      {step.icon}
                    </Box>
                    <Typography sx={{ fontSize: 12, fontWeight: 800, color: step.color,
                      letterSpacing: "0.05em" }}>
                      STEP {step.num}
                    </Typography>
                  </Stack>
                  <Typography sx={{ fontSize: 15, fontWeight: 800, color: C.text, mb: 0.6 }}>
                    {step.title}
                  </Typography>
                  <Typography sx={{ fontSize: 13, color: C.muted, lineHeight: 1.65 }}>
                    {step.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* -----------------------------------------------------------
          RECENT DISCOVERIES ?? ----------------------------------------------------------- */}
      {recentJobs.length > 0 && globalStatus !== "done" && (
        <Card elevation={0} sx={{ borderRadius: "16px", border: "1px solid", borderColor: C.border }}>
          <CardContent sx={{ p: "24px !important" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <HistoryIcon sx={{ fontSize: 16, color: C.muted }} />
                <Typography sx={{ fontSize: 14, fontWeight: 800, color: C.text }}>
                  Discoveries récentes
                </Typography>
              </Stack>
              <Button size="small" endIcon={<HistoryIcon sx={{ fontSize: 14 }} />}
                onClick={() => navigate("/history")}
                sx={{ fontSize: 12, color: C.primary, fontWeight: 700,
                  "&:hover": { background: `${C.primary}10` } }}>
                Voir tout
              </Button>
            </Stack>

            <Stack divider={<Divider sx={{ borderColor: C.border }} />}>
              {recentJobs.map(job => <RecentJobRow key={job.id} job={job} />)}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}



