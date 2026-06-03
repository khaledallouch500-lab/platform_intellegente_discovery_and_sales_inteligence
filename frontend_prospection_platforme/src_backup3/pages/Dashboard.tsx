/**
 * Dashboard.tsx "” Confoline Sales Intelligence
 * Ultra-premium B2B dashboard "” connecté aux vraies données backend
 */

import React from "react";
import {
  Box, Card, CardContent, Typography, Stack, Chip, Divider, Button,
  CircularProgress, Avatar, LinearProgress,
} from "@mui/material";
import { GridLegacy as Grid } from "@mui/material";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AcUnitIcon from "@mui/icons-material/AcUnit";
import WorkIcon from "@mui/icons-material/Work";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import InsightsIcon from "@mui/icons-material/Insights";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import BoltIcon from "@mui/icons-material/Bolt";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import PersonSearchIcon from "@mui/icons-material/PersonSearch";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
} from "recharts";
import { useNavigate } from "react-router-dom";
import useProspects from "../hooks/useProspects";
import { discoveryService } from "../services/discovery.service";
import type { Job } from "../types/Job";
import type { Prospect } from "../types/Prospect";

// â”€â”€ Palette â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
  white:    "#FFFFFF",
};

const LABEL_CONFIG: Record<string, { bg: string; color: string; label: string }> = {
  HOT:  { bg: "#FEE2E2", color: C.red,    label: "HOT"  },
  WARM: { bg: "#FEF3C7", color: C.warm,   label: "WARM" },
  COLD: { bg: "#F3F4F6", color: C.muted,  label: "COLD" },
};

const PIE_COLORS = [C.red, C.warm, "#6B7280"];

function labelConfig(label?: string) {
  return LABEL_CONFIG[label?.toUpperCase() || ""]  LABEL_CONFIG.COLD;
}

function scoreColor(score: number) {
  if (score >= 75) return C.red;
  if (score >= 45) return C.warm;
  return C.muted;
}

function formatRelative(iso?: string) {
  if (!iso) return "";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return "Il y a quelques min";
    if (h < 24) return `Il y a ${h}h`;
    const d = Math.floor(h / 24);
    return `Il y a ${d}j`;
  } catch { return ""; }
}

// â”€â”€ Sub-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function KpiCard({
  title, value, icon, color, loading, sublabel, onClick,
}: {
  title: string; value: React.ReactNode; icon: React.ReactNode; color: string;
  loading?: boolean; sublabel?: string; onClick?: () => void;
}) {
  return (
    <Card
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: "18px",
        overflow: "hidden",
        cursor: onClick ? "pointer" : "default",
        border: "1px solid rgba(109,40,217,0.10)",
        background: "linear-gradient(180deg, #FFFFFF 0%, #FBFAFF 100%)",
        boxShadow: "0 10px 30px rgba(109,40,217,0.07), 0 1px 2px rgba(15,10,30,0.04)",
        transition: "all 180ms cubic-bezier(0.4,0,0.2,1)",
        position: "relative",
        "&:before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          right: 0,
          height: 3,
          background: color,
          opacity: 0.9,
        },
        "&:hover": onClick ? {
          transform: "translateY(-3px)",
          boxShadow: "0 18px 42px rgba(109,40,217,0.14)",
          borderColor: "rgba(109,40,217,0.22)",
        } : {},
      }}
    >
      <CardContent sx={{ p: "20px !important" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{
              fontSize: 10,
              fontWeight: 900,
              color: "#9B91C4",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              mb: 1.1,
            }}>
              {title}
            </Typography>

            {loading ? (
              <CircularProgress size={20} sx={{ color }} />
            ) : (
              <Typography sx={{
                fontSize: 34,
                fontWeight: 900,
                color: "#0F0A1E",
                letterSpacing: "-0.055em",
                lineHeight: 0.95,
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {value}
              </Typography>
            )}

            {sublabel && (
              <Typography sx={{ fontSize: 12, color: "#9B91C4", mt: 1.2, fontWeight: 600 }}>
                {sublabel}
              </Typography>
            )}
          </Box>

          <Box sx={{
            width: 52,
            height: 52,
            borderRadius: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `${color}12`,
            color,
            flexShrink: 0,
            border: `1px solid ${color}18`,
          }}>
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function ProspectCard({ p, rank }: { p: Prospect; rank: number }) {
  const navigate = useNavigate();
  const cfg = labelConfig(p.label);
  const initials = p.company?.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  const avatarBg = [C.primary, C.blue, "#7C3AED", "#0891B2", "#059669"][rank % 5];

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "14px", border: "1px solid", borderColor: C.border,
        cursor: "pointer", transition: "all 0.18s",
        "&:hover": { borderColor: C.primary, boxShadow: "0 4px 20px rgba(98,84,232,0.12)", transform: "translateY(-2px)" },
      }}
      onClick={() => navigate(`/prospects/${p.id}`)}
    >
      <CardContent sx={{ p: "16px !important" }}>
        <Stack direction="row" alignItems="flex-start" spacing={1.5} mb={1.2}>
          <Avatar sx={{ width: 36, height: 36, fontSize: 13, fontWeight: 800, background: avatarBg, flexShrink: 0 }}>
            {initials}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: C.text }} noWrap>{p.company}</Typography>
            <Typography sx={{ fontSize: 11, color: C.muted }} noWrap>
              {[p.country, p.industry || p.sector].filter(Boolean).join(" . ") || ""”"}
            </Typography>
          </Box>
          <Box sx={{
            px: 1, py: 0.3, borderRadius: "6px", background: cfg.bg,
            color: cfg.color, fontSize: 10, fontWeight: 800, letterSpacing: "0.06em",
            flexShrink: 0,
          }}>
            {cfg.label}
          </Box>
        </Stack>

        {/* Score bar */}
        <Stack direction="row" alignItems="center" spacing={1} mb={1}>
          <Box sx={{ flex: 1, height: 5, borderRadius: 999, background: C.border, overflow: "hidden" }}>
            <Box sx={{ width: `${Math.min(p.score, 100)}%`, height: "100%", borderRadius: 999,
              background: scoreColor(p.score), transition: "width 0.5s ease" }} />
          </Box>
          <Typography sx={{ fontSize: 14, fontWeight: 900, color: scoreColor(p.score), minWidth: 28, textAlign: "right" }}>
            {p.score}
          </Typography>
        </Stack>

        {/* Tags */}
        <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
          {p.recommended_service && (
            <Chip label={p.recommended_service} size="small"
              sx={{ fontSize: 10, height: 18, background: `${C.primary}12`, color: C.primary, fontWeight: 700 }} />
          )}
          {p.cluster_label && (
            <Chip label={p.cluster_label} size="small"
              sx={{ fontSize: 10, height: 18, background: "#F3F4F6", color: C.muted }} />
          )}
          {p.nb_signals_total != null && p.nb_signals_total > 0 && (
            <Chip icon={<BoltIcon sx={{ fontSize: "10px !important" }} />}
              label={`${p.nb_signals_total} signaux`} size="small"
              sx={{ fontSize: 10, height: 18, background: "#FEF3C7", color: C.warm }} />
          )}
        </Stack>

        <Stack direction="row" spacing={0.8} mt={1.5}>
          <Button size="small" variant="outlined"
            sx={{ flex: 1, fontSize: 11, py: 0.5, borderRadius: "8px", borderColor: C.border, color: C.muted,
              "&:hover": { borderColor: C.primary, color: C.primary } }}
            onClick={(e) => { e.stopPropagation(); useNavigate()(`/prospects/${p.id}`); }}>
            Détails
          </Button>
          {p.company_id && (
            <Button size="small" variant="contained"
              sx={{ flex: 1, fontSize: 11, py: 0.5, borderRadius: "8px",
                background: C.primary, "&:hover": { background: "#5046D6" } }}
              onClick={(e) => {
                e.stopPropagation();
                const nav = document.createElement("a");
                nav.href = `/company/${p.company_id}/report`;
                window.location.href = nav.href;
              }}>
              Rapport
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function JobStatusIcon({ status }: { status: string }) {
  if (status === "DONE") return <CheckCircleIcon sx={{ fontSize: 16, color: C.green }} />;
  if (status === "FAILED") return <ErrorIcon sx={{ fontSize: 16, color: C.red }} />;
  return <HourglassTopIcon sx={{ fontSize: 16, color: C.warm }} />;
}

// â”€â”€ Main â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function Dashboard() {
  const navigate = useNavigate();
  const { prospects, loading: prospectsLoading } = useProspects();
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = React.useState(false);

  const getJobReportUrl = (job: Job): string | null => {
    const result = job.result;
    if (!result) return null;

    // report_url ignoré
  if (result.company_id) {
      return `/company/${result.company_id}/report`;
    }

    if (result.company) {
      return `/company/report?name=${encodeURIComponent(result.company)}`;
    }

    return null;
  };

  React.useEffect(() => {
    setJobsLoading(true);
    discoveryService.listJobs({ limit: 10 })
      .then(setJobs)
      .catch(() => setJobs([]))
      .finally(() => setJobsLoading(false));
  }, []);

  // â”€â”€ KPIs â”€â”€
  const total  = prospects.length;
  const hot    = prospects.filter(p => (p.label || p.stage) === "HOT").length;
  const warm   = prospects.filter(p => (p.label || p.stage) === "WARM").length;
  const cold   = prospects.filter(p => !p.label || p.label === "COLD").length - warm - hot > 0
    ? prospects.filter(p => !["HOT","WARM"].includes(p.label || p.stage || "")).length
    : Math.max(0, total - hot - warm);
  const activeJobs = jobs.filter(j => j.status === "RUNNING" || j.status === "PENDING").length;
  const doneJobs   = jobs.filter(j => j.status === "DONE").length;
  const avgScore   = total > 0
    ? Math.round(prospects.reduce((s, p) => s + (p.score || 0), 0) / total)
    : 0;

  // â”€â”€ Top prospects â”€â”€
  const topProspects = React.useMemo(() =>
    [...prospects]
      .sort((a, b) => {
        const labelOrder: Record<string, number> = { HOT: 0, WARM: 1, COLD: 2 };
        const la = labelOrder[a.label || ""]  2;
        const lb = labelOrder[b.label || ""]  2;
        if (la !== lb) return la - lb;
        return (b.score || 0) - (a.score || 0);
      })
      .slice(0, 6),
  [prospects]);

  // â”€â”€ Distribution donut data â”€â”€
  const distData = [
    { name: "HOT",  value: hot  },
    { name: "WARM", value: warm },
    { name: "COLD", value: Math.max(0, total - hot - warm) },
  ].filter(d => d.value > 0);

  // â”€â”€ Recommended actions â”€â”€
  const failedJobs = jobs.filter(j => j.status === "FAILED").length;
  const actions: { icon: React.ReactNode; title: string; sub: string; cta: string; path: string; color: string }[] = [];
  if (hot > 0) actions.push({ icon: <WhatshotIcon sx={{ fontSize: 18 }} />, title: `${hot} prospect${hot > 1 ? "s" : ""} HOT à traiter`, sub: "Score élevé "” agir maintenant", cta: "Voir les HOT", path: "/prospects", color: C.red });
  if (warm > 0) actions.push({ icon: <TrendingUpIcon sx={{ fontSize: 18 }} />, title: `${warm} prospect${warm > 1 ? "s" : ""} WARM à relancer`, sub: "Opportunités à convertir", cta: "Voir les WARM", path: "/prospects", color: C.warm });
  if (failedJobs > 0) actions.push({ icon: <AutorenewIcon sx={{ fontSize: 18 }} />, title: `${failedJobs} job${failedJobs > 1 ? "s" : ""} échoué${failedJobs > 1 ? "s" : ""}`, sub: "Relancer les discoveries en erreur", cta: "Voir l'historique", path: "/history", color: C.orange });
  actions.push({ icon: <PersonSearchIcon sx={{ fontSize: 18 }} />, title: "Lancer une nouvelle discovery", sub: "Analyser une nouvelle entreprise cible", cta: "Démarrer", path: "/new-discovery", color: C.primary });

  // â”€â”€ Empty state global â”€â”€
  const isEmpty = !prospectsLoading && !jobsLoading && total === 0 && jobs.length === 0;

  return (
    <Box>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          HERO ?? â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Box sx={{
        borderRadius: "24px",
        background: "linear-gradient(135deg, #2D0B6B 0%, #5B21B6 48%, #7C3AED 100%)",
        p: { xs: "24px", md: "34px 38px" },
        mb: 3,
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 24px 60px rgba(76,29,149,0.28)",
        border: "1px solid rgba(255,255,255,0.16)",
      }}>
        <Box sx={{
          position: "absolute",
          inset: 0,
          opacity: 0.35,
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.20) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }} />

        <Box sx={{
          position: "absolute",
          width: 360,
          height: 360,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.22), transparent 62%)",
          right: -120,
          top: -130,
          filter: "blur(2px)",
        }} />

        <Grid container spacing={3} alignItems="center" sx={{ position: "relative", zIndex: 1 }}>
          <Grid item xs={12} md={7}>
            <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
              <Box sx={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: "#22C55E",
                boxShadow: "0 0 0 4px rgba(34,197,94,0.22)",
              }} />
              <Typography sx={{
                fontSize: 11,
                color: "rgba(255,255,255,0.76)",
                fontWeight: 800,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}>
                
              </Typography>
            </Stack>

            <Typography sx={{
              fontSize: { xs: 28, md: 38 },
              fontWeight: 900,
              color: "#fff",
              lineHeight: 1.05,
              letterSpacing: "-0.045em",
              mb: 1.5,
            }}>
              <br />Sales Intelligence
            </Typography>

            <Typography sx={{
              fontSize: 14,
              color: "rgba(255,255,255,0.78)",
              mb: 3,
              lineHeight: 1.75,
              maxWidth: 560,
            }}>
              Priorisez les comptes, suivez les discoveries et identifiez les meilleures opportunit?s commerciales ? traiter aujourd?hui.
            </Typography>

            <Stack direction="row" spacing={1.5} flexWrap="wrap" gap={1}>
              <Button
      variant="contained"
                startIcon={<RocketLaunchIcon sx={{ fontSize: 16 }} />}
                onClick={() => navigate("/new-discovery")}
                sx={{
                  background: "#FFFFFF",
                  color: "#4C1D95",
                  fontWeight: 900,
                  borderRadius: "12px",
                  px: 2.6,
                  py: 1.05,
                  fontSize: 13,
                  boxShadow: "0 10px 28px rgba(0,0,0,0.18)",
                  "&:hover": {
                    background: "#F5F3FF",
                    transform: "translateY(-1px)",
                    boxShadow: "0 14px 34px rgba(0,0,0,0.22)",
                  },
                }}
              >
                Lancer une Discovery
              </Button>

              <Button
      variant="outlined"
                startIcon={<PeopleAltIcon sx={{ fontSize: 16 }} />}
                onClick={() => navigate("/prospects")}
                sx={{
                  borderColor: "rgba(255,255,255,0.34)",
                  color: "#FFFFFF",
                  fontWeight: 800,
                  borderRadius: "12px",
                  px: 2.6,
                  py: 1.05,
                  fontSize: 13,
                  background: "rgba(255,255,255,0.08)",
                  backdropFilter: "blur(10px)",
                  "&:hover": {
                    borderColor: "#FFFFFF",
                    background: "rgba(255,255,255,0.14)",
                    transform: "translateY(-1px)",
                  },
                }}
              >
                Voir les prospects
              </Button>
            </Stack>
          </Grid>

          <Grid item xs={12} md={5}>
            <Grid container spacing={1.4}>
              {[
                { label: "Prospects", value: prospectsLoading ? "?" : total },
                { label: "Score moyen", value: prospectsLoading ? "?" : avgScore || "?" },
                { label: "Discoveries", value: jobsLoading ? "?" : jobs.length },
                { label: "Jobs actifs", value: jobsLoading ? "?" : activeJobs },
              ].map((k) => (
                <Grid key={k.label} item xs={6}>
                  <Box sx={{
                    background: "rgba(255,255,255,0.11)",
                    borderRadius: "16px",
                    p: "16px 18px",
                    border: "1px solid rgba(255,255,255,0.18)",
                    backdropFilter: "blur(12px)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                  }}>
                    <Typography sx={{
                      fontSize: 24,
                      fontWeight: 900,
                      color: "#FFFFFF",
                      letterSpacing: "-0.04em",
                      fontFamily: "'JetBrains Mono', monospace",
                    }}>
                      {k.value}
                    </Typography>
                    <Typography sx={{
                      fontSize: 10,
                      color: "rgba(255,255,255,0.66)",
                      fontWeight: 800,
                      letterSpacing: "0.10em",
                      textTransform: "uppercase",
                      mt: 0.4,
                    }}>
                      {k.label}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>
      </Box>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          EMPTY STATE ?? â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {isEmpty && (
        <Card elevation={0} sx={{
          borderRadius: "16px", border: "1px dashed", borderColor: C.border,
          textAlign: "center", py: 8, mb: 3,
        }}>
          <CardContent>
            <Box sx={{ fontSize: 48, mb: 2 }}>ðŸ”­</Box>
            <Typography sx={{ fontSize: 20, fontWeight: 800, color: C.text, mb: 1 }}>
              Aucune discovery pour l'instant
            </Typography>
            <Typography sx={{ fontSize: 14, color: C.muted, mb: 3, maxWidth: 400, mx: "auto" }}>
              Lancez votre première discovery pour générer des prospects, des rapports et alimenter votre pipeline.
            </Typography>
            <Button variant="contained" size="large" startIcon={<RocketLaunchIcon />}
              onClick={() => navigate("/new-discovery")}
              sx={{ borderRadius: "12px", fontWeight: 800, px: 4,
                background: `linear-gradient(135deg, ${C.primary}, ${C.blue})` }}>
              Lancer une Discovery
            </Button>
          </CardContent>
        </Card>
      )}

      {!isEmpty && (
        <>
          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              KPI ROW ?? â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="Total" value={total} icon={<PeopleAltIcon />} color={C.blue}
                loading={prospectsLoading} onClick={() => navigate("/prospects")} />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="HOT" value={hot} icon={<WhatshotIcon />} color={C.red}
                loading={prospectsLoading} onClick={() => navigate("/prospects")} />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="WARM" value={warm} icon={<TrendingUpIcon />} color={C.warm}
                loading={prospectsLoading} onClick={() => navigate("/prospects")} />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="COLD" value={Math.max(0, total - hot - warm)} icon={<AcUnitIcon />} color={C.muted}
                loading={prospectsLoading} onClick={() => navigate("/prospects")} />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="Score moyen" value={avgScore || ""”"} icon={<InsightsIcon />} color={C.primary}
                loading={prospectsLoading} />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <KpiCard title="Discoveries" value={doneJobs} icon={<WorkIcon />} color="#0891B2"
                loading={jobsLoading} sublabel={`${activeJobs} en cours`} onClick={() => navigate("/history")} />
            </Grid>
          </Grid>

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              TOP PROSPECTS + DISTRIBUTION ?? â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* Top Prospects */}
            <Grid item xs={12} md={8}>
              <Card elevation={0} sx={{
                borderRadius: "22px",
                border: "1px solid rgba(109,40,217,0.10)",
                height: "100%",
                background: "linear-gradient(180deg,#FFFFFF 0%,#FCFBFF 100%)",
                boxShadow: "0 18px 46px rgba(109,40,217,0.08)",
                overflow: "hidden",
              }}>
                <CardContent sx={{ p: "24px !important" }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
                    <Box>
                      <Typography sx={{ fontSize: 16, fontWeight: 800, color: C.text }}>
                        Priorités commerciales
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: C.muted }}>
                        Top prospects triés par label et score
                      </Typography>
                    </Box>
                    <Button endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />} size="small"
                      onClick={() => navigate("/prospects")}
                      sx={{ fontSize: 12, color: C.primary, fontWeight: 700,
                        "&:hover": { background: `${C.primary}10` } }}>
                      Voir tout
                    </Button>
                  </Stack>

                  {prospectsLoading ? (
                    <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
                      <CircularProgress size={28} sx={{ color: C.primary }} />
                    </Box>
                  ) : topProspects.length === 0 ? (
                    <Box sx={{ py: 5, textAlign: "center" }}>
                      <Typography sx={{ color: C.muted, fontSize: 13, mb: 1.5 }}>
                        Aucun prospect "” lancez une discovery.
                      </Typography>
                      <Button size="small" variant="contained" onClick={() => navigate("/new-discovery")}
                        sx={{ borderRadius: "8px", fontWeight: 700,
                          background: `linear-gradient(135deg, ${C.primary}, ${C.blue})` }}>
                        Nouvelle Discovery
                      </Button>
                    </Box>
                  ) : (
                    <Grid container spacing={1.5}>
                      {topProspects.map((p, idx) => (
                        <Grid key={p.id} item xs={12} sm={6}>
                          <ProspectCardDashboard p={p} rank={idx} />
                        </Grid>
                      ))}
                    </Grid>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Distribution + Actions */}
            <Grid item xs={12} md={4}>
              <Stack spacing={2} sx={{ height: "100%" }}>
                {/* Donut Distribution */}
                <Card elevation={0} sx={{
                    borderRadius: "22px",
                    border: "1px solid rgba(109,40,217,0.10)",
                    background: "linear-gradient(180deg,#FFFFFF 0%,#FCFBFF 100%)",
                    boxShadow: "0 18px 46px rgba(109,40,217,0.08)",
                    overflow: "hidden",
                  }}>
                  <CardContent sx={{ p: "20px !important" }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 800, color: C.text, mb: 1 }}>
                      Distribution
                    </Typography>
                    {prospectsLoading ? (
                      <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                        <CircularProgress size={24} sx={{ color: C.primary }} />
                      </Box>
                    ) : total === 0 ? (
                      <Box sx={{ py: 3, textAlign: "center" }}>
                        <Typography sx={{ color: C.subtle, fontSize: 12 }}>Aucune donnée</Typography>
                      </Box>
                    ) : (
                      <Stack direction="row" alignItems="center" spacing={0}>
                        <Box sx={{ position: "relative", flexShrink: 0 }}>
                          <PieChart width={110} height={110}>
                            <Pie data={distData} cx={50} cy={50} innerRadius={32} outerRadius={50}
                              dataKey="value" startAngle={90} endAngle={-270} paddingAngle={2}>
                              {distData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                            </Pie>
                            <Tooltip formatter={(value) => [Number(value ?? 0), ""]} />
                          </PieChart>
                          <Box sx={{ position: "absolute", top: "50%", left: "50%",
                            transform: "translate(-50%,-50%)", textAlign: "center" }}>
                            <Typography sx={{ fontSize: 16, fontWeight: 900, color: C.text, lineHeight: 1 }}>{total}</Typography>
                            <Typography sx={{ fontSize: 9, color: C.subtle }}>total</Typography>
                          </Box>
                        </Box>
                        <Stack spacing={1} sx={{ flex: 1, pl: 1 }}>
                          {[{ label: "HOT", value: hot, color: C.red }, { label: "WARM", value: warm, color: C.warm },
                            { label: "COLD", value: Math.max(0, total - hot - warm), color: C.muted }]
                            .map(d => (
                              <Stack key={d.label} direction="row" alignItems="center" justifyContent="space-between">
                                <Stack direction="row" alignItems="center" spacing={0.8}>
                                  <Box sx={{ width: 8, height: 8, borderRadius: "50%", background: d.color, flexShrink: 0 }} />
                                  <Typography sx={{ fontSize: 12, color: C.muted }}>{d.label}</Typography>
                                </Stack>
                                <Typography sx={{ fontSize: 13, fontWeight: 800, color: C.text }}>{d.value}</Typography>
                              </Stack>
                            ))}
                        </Stack>
                      </Stack>
                    )}
                  </CardContent>
                </Card>

                {/* Recommended Actions */}
                <Card elevation={0} sx={{
                    borderRadius: "22px",
                    border: "1px solid rgba(109,40,217,0.10)",
                    flex: 1,
                    background: "linear-gradient(180deg,#FFFFFF 0%,#FCFBFF 100%)",
                    boxShadow: "0 18px 46px rgba(109,40,217,0.08)",
                    overflow: "hidden",
                  }}>
                  <CardContent sx={{ p: "20px !important" }}>
                    <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                      <NotificationsActiveIcon sx={{ fontSize: 16, color: C.primary }} />
                      <Typography sx={{ fontSize: 14, fontWeight: 800, color: C.text }}>
                        Actions recommandées
                      </Typography>
                    </Stack>
                    <Stack spacing={1.2}>
                      {actions.slice(0, 4).map((a, i) => (
                        <Stack key={i} direction="row" alignItems="center" spacing={1.2}
                          sx={{
                            p: "10px 12px", borderRadius: "10px", cursor: "pointer",
                            border: "1px solid", borderColor: C.border,
                            transition: "all 0.15s",
                            "&:hover": { borderColor: a.color, background: `${a.color}06`, transform: "translateX(2px)" },
                          }}
                          onClick={() => navigate(a.path)}>
                          <Box sx={{ color: a.color, flexShrink: 0, display: "flex" }}>{a.icon}</Box>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontSize: 12, fontWeight: 700, color: C.text }} noWrap>{a.title}</Typography>
                            <Typography sx={{ fontSize: 11, color: C.subtle }} noWrap>{a.sub}</Typography>
                          </Box>
                          <ArrowForwardIcon sx={{ fontSize: 14, color: C.subtle, flexShrink: 0 }} />
                        </Stack>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>
            </Grid>
          </Grid>

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              RECENT DISCOVERIES ?? â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          <Card elevation={0} sx={{ borderRadius: "16px", border: "1px solid", borderColor: C.border }}>
            <CardContent sx={{ p: "24px !important" }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
                <Box>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: C.text }}>
                    Discoveries récentes
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: C.muted }}>
                    Historique des analyses lancées
                  </Typography>
                </Box>
                <Button endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />} size="small"
                  onClick={() => navigate("/history")}
                  sx={{ fontSize: 12, color: C.primary, fontWeight: 700,
                    "&:hover": { background: `${C.primary}10` } }}>
                  Tout l'historique
                </Button>
              </Stack>

              {jobsLoading ? (
                <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
                  <CircularProgress size={28} sx={{ color: C.primary }} />
                </Box>
              ) : jobs.length === 0 ? (
                <Box sx={{ py: 4, textAlign: "center" }}>
                  <Typography sx={{ color: C.muted, fontSize: 13 }}>
                    Aucune discovery lancée "” commencez maintenant.
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={0} divider={<Divider sx={{ borderColor: C.border }} />}>
                  {jobs.slice(0, 7).map((j) => {
                    const company = j.result?.company || j.url?.replace(/https?:\/\//, "").split("/")[0] || j.id;
                    const score   = j.result?.score;
                    const label   = j.result?.label;
                    const canReport = j.status === "DONE" && j.result?.company;
                    const JOB_LABELS: Record<string, string> = {
                      DONE: "Terminé", RUNNING: "En cours", PENDING: "En attente", FAILED: "Ã‰choué",
                    };
                    const JOB_COLORS: Record<string, string> = {
                      DONE: C.green, RUNNING: C.primary, PENDING: C.warm, FAILED: C.red,
                    };
                    return (
                      <Stack key={j.id} direction="row" alignItems="center" spacing={2}
                        py={1.5} px={0.5}
                        sx={{ cursor: canReport ? "pointer" : "default", borderRadius: "8px",
                          transition: "background 0.15s",
                          "&:hover": canReport ? { background: "#FAFBFF" } : {} }}
                        onClick={() => {
                          const url = getJobReportUrl(j);
                          if (url) navigate(url);
                        }}
                      >
                        <Box sx={{ width: 36, height: 36, borderRadius: "10px", background: `${C.primary}10`,
                          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <JobStatusIcon status={j.status} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontSize: 13, fontWeight: 700, color: C.text }} noWrap>{company}</Typography>
                          <Typography sx={{ fontSize: 11, color: C.muted }}>
                            {formatRelative(j.created_at)}
                            {j.duration_s != null && ` . ${Math.round(j.duration_s)}s`}
                            {j.result?.completeness != null && ` . ${j.result.completeness}% complet`}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} alignItems="center" flexShrink={0}>
                          {label && (
                            <Box sx={{
                              px: 1, py: 0.2, borderRadius: "5px", fontSize: 10, fontWeight: 800,
                              background: labelConfig(label).bg, color: labelConfig(label).color,
                            }}>
                              {label}
                            </Box>
                          )}
                          {score != null && (
                            <Typography sx={{ fontSize: 14, fontWeight: 900, color: scoreColor(score) }}>{score}</Typography>
                          )}
                          <Chip size="small" label={JOB_LABELS[j.status] || j.status}
                            sx={{ fontSize: 10, height: 20, fontWeight: 700,
                              background: `${JOB_COLORS[j.status] || C.muted}18`,
                              color: JOB_COLORS[j.status] || C.muted }} />
                          {canReport && (
                            <Button size="small" startIcon={<InsightsIcon sx={{ fontSize: 12 }} />}
                              sx={{ fontSize: 11, color: C.primary, fontWeight: 700, py: 0.3, minWidth: 0,
                                "&:hover": { background: `${C.primary}10` } }}
                              onClick={(e) => {
                                e.stopPropagation();
                                const url = getJobReportUrl(j);
                                if (url) navigate(url);
                              }}>
                              Rapport
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
}

// â”€â”€ Prospect card inline (évite le problème useNavigate dans sous-composant) â”€â”€
function ProspectCardDashboard({ p, rank }: { p: Prospect; rank: number }) {
  const navigate = useNavigate();
  const cfg = labelConfig(p.label);
  const initials = p.company?.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase() || "?";

  const avatarBg = [
    "linear-gradient(135deg,#6D28D9,#8B5CF6)",
    "linear-gradient(135deg,#2563EB,#60A5FA)",
    "linear-gradient(135deg,#0891B2,#22D3EE)",
    "linear-gradient(135deg,#059669,#34D399)",
    "linear-gradient(135deg,#DC2626,#F87171)",
  ][rank % 5];

  const score = Number(p.score || 0);
  const service = p.recommended_service || "Service ? qualifier";
  const meta = [p.country, p.industry || p.sector].filter(Boolean).join(" ? ") || "Donn?es entreprise";
  const signals = Number(p.nb_signals_total || 0);

  return (
    <Card
      elevation={0}
      onClick={() => navigate(`/prospects/${p.id}`)}
      sx={{
        borderRadius: "18px",
        border: "1px solid rgba(109,40,217,0.10)",
        background: "linear-gradient(180deg,#FFFFFF 0%,#FCFBFF 100%)",
        cursor: "pointer",
        transition: "all 180ms cubic-bezier(0.4,0,0.2,1)",
        boxShadow: "0 8px 24px rgba(109,40,217,0.06)",
        overflow: "hidden",
        position: "relative",
        "&:before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: cfg.color,
          opacity: 0.85,
        },
        "&:hover": {
          borderColor: "rgba(109,40,217,0.24)",
          boxShadow: "0 18px 42px rgba(109,40,217,0.13)",
          transform: "translateY(-3px)",
        },
      }}
    >
      <CardContent sx={{ p: "16px 16px 15px 18px !important" }}>
        <Stack direction="row" alignItems="flex-start" spacing={1.35}>
          <Avatar
      sx={{
              width: 42,
              height: 42,
              fontSize: 13,
              fontWeight: 900,
              background: avatarBg,
              color: "#FFFFFF",
              boxShadow: "0 8px 18px rgba(109,40,217,0.22)",
              flexShrink: 0,
            }}
          >
            {initials}
          </Avatar>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
              <Typography sx={{ fontSize: 14, fontWeight: 900, color: "#0F0A1E", lineHeight: 1.15 }} noWrap>
                {p.company}
              </Typography>

              <Box
      sx={{
                  px: 1,
                  py: 0.35,
                  borderRadius: "999px",
                  background: cfg.bg,
                  color: cfg.color,
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: "0.06em",
                  flexShrink: 0,
                }}
              >
                {cfg.label}
              </Box>
            </Stack>

            <Typography sx={{ fontSize: 11.5, color: "#6B5F9E", mt: 0.35 }} noWrap>
              {meta}
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ mt: 1.55, mb: 1.25 }}>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" mb={0.65}>
            <Typography
      sx={{
                fontSize: 10,
                color: "#9B91C4",
                fontWeight: 900,
                letterSpacing: "0.10em",
                textTransform: "uppercase",
              }}
            >
              Score commercial
            </Typography>

            <Typography
      sx={{
                fontSize: 21,
                fontWeight: 900,
                color: scoreColor(score),
                fontFamily: "'JetBrains Mono', monospace",
                letterSpacing: "-0.05em",
              }}
            >
              {score}
            </Typography>
          </Stack>

          <Box
      sx={{
              height: 6,
              borderRadius: 999,
              background: "rgba(109,40,217,0.08)",
              overflow: "hidden",
            }}
          >
            <Box
      sx={{
                width: `${Math.min(score, 100)}%`,
                height: "100%",
                borderRadius: 999,
                background: scoreColor(score),
                transition: "width 500ms ease",
              }}
            />
          </Box>
        </Box>

        <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75} sx={{ mb: 1.45 }}>
          <Chip
      label={service}
            size="small"
            sx={{
              fontSize: 10.5,
              height: 23,
              background: "#F5F3FF",
              color: "#5B21B6",
              border: "1px solid #DDD6FE",
              fontWeight: 800,
              maxWidth: 180,
              "& .MuiChip-label": {
                overflow: "hidden",
                textOverflow: "ellipsis",
              },
            }}
          />

          {signals > 0 && (
            <Chip
      icon={<BoltIcon sx={{ fontSize: "11px !important", color: "#D97706 !important" }} />}
              label={`${signals} signal${signals > 1 ? "x" : ""}`}
              size="small"
              sx={{
                fontSize: 10.5,
                height: 23,
                background: "#FFF7ED",
                color: "#D97706",
                border: "1px solid #FED7AA",
                fontWeight: 800,
              }}
            />
          )}
        </Stack>

        <Stack direction="row" spacing={0.9}>
          <Button
      size="small"
            variant="outlined"
            sx={{
              flex: 1,
              fontSize: 11,
              py: 0.6,
              borderRadius: "10px",
              borderColor: "rgba(109,40,217,0.14)",
              background: "#FFFFFF",
              color: "#6B5F9E",
              fontWeight: 800,
              "&:hover": {
                borderColor: "#7C3AED",
                background: "#F5F3FF",
                color: "#5B21B6",
              },
            }}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/prospects/${p.id}`);
            }}
          >
            D?tails
          </Button>

          {p.company_id && (
            <Button
      size="small"
              variant="contained"
              sx={{
                flex: 1,
                fontSize: 11,
                py: 0.6,
                borderRadius: "10px",
                fontWeight: 900,
                background: "linear-gradient(135deg,#5B21B6,#7C3AED)",
                boxShadow: "0 8px 18px rgba(109,40,217,0.20)",
                "&:hover": {
                  background: "linear-gradient(135deg,#4C1D95,#6D28D9)",
                  boxShadow: "0 12px 26px rgba(109,40,217,0.30)",
                },
              }}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/company/${p.company_id}/report`);
              }}
            >
              Rapport
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}


