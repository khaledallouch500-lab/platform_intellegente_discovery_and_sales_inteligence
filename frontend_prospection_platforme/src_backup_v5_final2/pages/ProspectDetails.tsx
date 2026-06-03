import React from "react";
import {
 Alert,
 Box,
 Button,
 Card,
 CardContent,
 Chip,
 CircularProgress,
 Divider,
 LinearProgress,
 Stack,
 Typography,
} from "@mui/material";
import { GridLegacy as Grid } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import InsightsIcon from "@mui/icons-material/Insights";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import PublicIcon from "@mui/icons-material/Public";
import BusinessIcon from "@mui/icons-material/Business";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import VerifiedIcon from "@mui/icons-material/Verified";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EmojiObjectsIcon from "@mui/icons-material/EmojiObjects";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import BookmarkAddIcon from "@mui/icons-material/BookmarkAdd";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CategoryIcon from "@mui/icons-material/Category";
import { useNavigate, useParams } from "react-router-dom";
import { prospectsService } from "../services/prospects.service";
import type { Prospect } from "../types/Prospect";

const C = {
 bg: "#F5F7FB",
 panel: "#FFFFFF",
 panel2: "#F8FAFC",
 border: "rgba(15,23,42,0.09)",
 borderStrong: "rgba(15,23,42,0.15)",
 text: "#0F172A",
 muted: "#64748B",
 mutedLight: "#94A3B8",
 blue: "#6254E8",
 violet: "#8B5CF6",
 blueLight: "rgba(98,84,232,0.08)",
 violetLight: "rgba(139,92,246,0.08)",
 green: "#10B981",
 amber: "#F59E0B",
 red: "#EF4444",
 teal: "#14B8A6",
 hot: "#EF4444",
 hotBg: "rgba(239,68,68,0.10)",
 hotBorder: "rgba(239,68,68,0.30)",
 warm: "#F59E0B",
 warmBg: "rgba(245,158,11,0.10)",
 warmBorder: "rgba(245,158,11,0.30)",
 cold: "#64748B",
 coldBg: "rgba(100,116,139,0.10)",
 coldBorder: "rgba(100,116,139,0.25)",
};

function isRecord(value: unknown): value is Record<string, unknown> {
 return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeText(value: unknown): string {
 if (value === null || value === undefined || value === "") return "";
 if (["string", "number", "boolean"].includes(typeof value)) return String(value);
 if (Array.isArray(value)) return value.map(safeText).filter((v) => v && v !== "").join(", ") || "";
 if (isRecord(value)) {
 const direct = value.nom ?? value.name ?? value.label ?? value.title ?? value.categorie;
 if (direct !== undefined && direct !== null && direct !== "") return safeText(direct);
 try {
 return JSON.stringify(value);
 } catch {
 return "";
 }
 }
 return String(value);
}

function hasValue(value: unknown): boolean {
 return safeText(value) !== "";
}

function getScore(p: Prospect) {
 return Number(p.final_score ?? p.score ?? 0);
}

function getLabelTokens(label?: string) {
 const normalized = String(label ?? "COLD").toUpperCase();
 if (normalized === "HOT") return { color: C.hot, bg: C.hotBg, border: C.hotBorder, emoji: "" };
 if (normalized === "WARM") return { color: C.warm, bg: C.warmBg, border: C.warmBorder, emoji: "" };
 return { color: C.cold, bg: C.coldBg, border: C.coldBorder, emoji: "" };
}

function getScoreColor(score: number) {
 if (score >= 75) return C.red;
 if (score >= 45) return C.amber;
 return C.muted;
}

function initials(name?: string) {
 const value = safeText(name);
 if (value === "") return "?";
 return value
 .split(" ")
 .map((w) => w[0])
 .join("")
 .toUpperCase()
 .slice(0, 2);
}

function formatDate(iso?: string | null) {
 if (!iso) return "";
 try {
 const date = new Date(iso);
 if (Number.isNaN(date.getTime())) return safeText(iso);
 return new Intl.DateTimeFormat("fr-FR", {
 day: "2-digit",
 month: "short",
 year: "numeric",
 hour: "2-digit",
 minute: "2-digit",
 }).format(date);
 } catch {
 return safeText(iso);
 }
}

function safeUrl(url?: unknown) {
 const value = safeText(url);
 if (value === "") return null;
 try {
 const normalized = value.startsWith("http") ? value : `https://${value}`;
 new URL(normalized);
 return normalized;
 } catch {
 return null;
 }
}

function SectionTitle({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
 return (
 <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
 {icon && (
 <Box
      sx={{
 width: 30,
 height: 30,
 borderRadius: "8px",
 bgcolor: C.blueLight,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 color: C.blue,
 "& svg": { fontSize: 16 },
 }}
 >
 {icon}
 </Box>
 )}
 <Typography
      component="div"
 sx={{
 fontSize: 13,
 fontWeight: 800,
 letterSpacing: "0.07em",
 textTransform: "uppercase",
 color: C.muted,
 fontFamily: "monospace",
 }}
 >
 {children}
 </Typography>
 </Stack>
 );
}

function KpiCard({
 label,
 value,
 sub,
 color,
 icon,
 progress,
}: {
 label: string;
 value: React.ReactNode;
 sub?: string;
 color: string;
 icon?: React.ReactNode;
 progress?: number;
}) {
 return (
 <Card
      sx={{
 height: "100%",
 borderRadius: "16px",
 bgcolor: C.panel,
 border: `1px solid ${C.border}`,
 boxShadow: "0 2px 12px rgba(15,23,42,0.05)",
 transition: "box-shadow 0.2s",
 "&:hover": { boxShadow: "0 6px 24px rgba(15,23,42,0.10)" },
 }}
 >
 <CardContent sx={{ p: "20px !important" }}>
 <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
 <Typography
      component="div"
 sx={{
 fontFamily: "monospace",
 fontSize: 10,
 letterSpacing: "0.1em",
 textTransform: "uppercase",
 color: C.mutedLight,
 fontWeight: 700,
 lineHeight: 1.6,
 }}
 >
 {label}
 </Typography>
 <Box
      sx={{
 width: 32,
 height: 32,
 borderRadius: "8px",
 bgcolor: `${color}14`,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 color,
 "& svg": { fontSize: 17 },
 flexShrink: 0,
 }}
 >
 {icon}
 </Box>
 </Stack>

 <Box sx={{ fontSize: 30, fontWeight: 900, color, lineHeight: 1.1, mt: 1, letterSpacing: "-0.02em" }}>
 {value}
 </Box>

 {sub && <Typography component="div" sx={{ mt: 0.6, fontSize: 11.5, color: C.muted }}>{sub}</Typography>}

 {typeof progress === "number" && (
 <LinearProgress
      variant="determinate"
 value={Math.max(0, Math.min(100, progress))}
 sx={{
 mt: 1.5,
 height: 4,
 borderRadius: 10,
 bgcolor: `${color}18`,
 "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 10 },
 }}
 />
 )}
 </CardContent>
 </Card>
 );
}

function InfoRow({ label, value, link }: { label: string; value?: React.ReactNode; link?: unknown }) {
 const url = safeUrl(link);
 return (
 <Stack
      direction="row"
 justifyContent="space-between"
 alignItems="center"
 spacing={2}
 sx={{ py: 1.1, borderBottom: `1px solid ${C.border}`, "&:last-child": { borderBottom: "none" } }}
 >
 <Typography
      component="div"
 sx={{
 fontFamily: "monospace",
 fontSize: 10,
 letterSpacing: "0.08em",
 textTransform: "uppercase",
 color: C.mutedLight,
 fontWeight: 700,
 flexShrink: 0,
 }}
 >
 {label}
 </Typography>
 {url ? (
 <Box
      component="a"
 href={url}
 target="_blank"
 rel="noopener noreferrer"
 sx={{
 color: C.blue,
 fontSize: 12.5,
 fontWeight: 700,
 textAlign: "right",
 textDecoration: "none",
 display: "flex",
 alignItems: "center",
 gap: 0.4,
 "&:hover": { textDecoration: "underline" },
 wordBreak: "break-all",
 }}
 >
 {value || safeText(link)}
 <OpenInNewIcon sx={{ fontSize: 12 }} />
 </Box>
 ) : (
 <Box sx={{ color: value ? C.text : C.mutedLight, fontSize: 12.5, textAlign: "right", fontWeight: value ? 700 : 400 }}>
 {value || ""}
 </Box>
 )}
 </Stack>
 );
}

function ActionButton({
 label,
 icon,
 onClick,
}: {
 label: string;
 icon: React.ReactNode;
 onClick: () => void;
}) {
 return (
 <Button
      fullWidth
        variant="outlined"
 startIcon={icon}
 onClick={onClick}
 sx={{
 borderRadius: "12px",
 py: 1.1,
 fontWeight: 800,
 fontSize: 13,
 justifyContent: "flex-start",
 color: C.text,
 borderColor: C.border,
 bgcolor: C.panel,
 "&:hover": { bgcolor: C.panel2, borderColor: C.borderStrong },
 }}
 >
 {label}
 </Button>
 );
}

function LoadingState() {
 return (
 <Box sx={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
 <Stack alignItems="center" spacing={2.5}>
 <Box sx={{ width: 64, height: 64, borderRadius: "18px", bgcolor: C.blueLight, display: "flex", alignItems: "center", justifyContent: "center" }}>
 <CircularProgress size={28} sx={{ color: C.blue }} />
 </Box>
 <Typography component="div" sx={{ color: C.muted, fontWeight: 600 }}>Loading prospect intelligence...</Typography>
 </Stack>
 </Box>
 );
}

function ErrorState({ message, onRetry, onBack }: { message: string; onRetry: () => void; onBack: () => void }) {
 return (
 <Box sx={{ p: 4, maxWidth: 500, mx: "auto", textAlign: "center" }}>
 <Box sx={{ width: 64, height: 64, borderRadius: "18px", bgcolor: "rgba(239,68,68,0.10)", display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 3 }}>
 <WarningAmberIcon sx={{ color: C.red, fontSize: 28 }} />
 </Box>
 <Typography component="div" sx={{ fontWeight: 800, fontSize: 18, mb: 1 }}>Unable to load prospect</Typography>
 <Typography component="div" sx={{ color: C.muted, mb: 3 }}>{safeText(message)}</Typography>
 <Stack direction="row" spacing={1.5} justifyContent="center">
 <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ borderRadius: "10px", borderColor: C.border, color: C.text }}>
 Retour aux prospects
 </Button>
 <Button variant="contained" onClick={onRetry} sx={{ borderRadius: "10px", bgcolor: C.blue, "&:hover": { bgcolor: "#5547D8" } }}>
 R?essayer
 </Button>
 </Stack>
 </Box>
 );
}

function EmptyState({ onBack }: { onBack: () => void }) {
 return (
 <Box sx={{ p: 4, maxWidth: 500, mx: "auto", textAlign: "center" }}>
 <Box sx={{ width: 64, height: 64, borderRadius: "18px", bgcolor: C.blueLight, display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 3 }}>
 <BusinessIcon sx={{ color: C.blue, fontSize: 28 }} />
 </Box>
 <Typography component="div" sx={{ fontWeight: 800, fontSize: 18, mb: 1 }}>Prospect introuvable</Typography>
 <Typography component="div" sx={{ color: C.muted, mb: 3 }}>Ce prospect n?existe pas ou a ?t? supprim?.</Typography>
 <Button variant="contained" startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ borderRadius: "10px", bgcolor: C.blue, "&:hover": { bgcolor: "#5547D8" } }}>
 Retour aux prospects
 </Button>
 </Box>
 );
}

export default function ProspectDetails() {
 const navigate = useNavigate();
 const { id: routeCompanyId } = useParams();
 const { id } = useParams<{ id: string }>();

 const [prospect, setProspect] = React.useState<Prospect | null>(null);
 const [loading, setLoading] = React.useState(true);
 const [error, setError] = React.useState<string | null>(null);

 const loadProspect = React.useCallback(async () => {
 if (!id) return;
 setLoading(true);
 setError(null);
 try {
 const data = await prospectsService.getById(id);
 setProspect(data ?? null);
 } catch (e: unknown) {
 setError(e instanceof Error ? e.message : "Impossible de charger les donn?es du prospect.");
 } finally {
 setLoading(false);
 }
 }, [id]);

 React.useEffect(() => {
 loadProspect();
 }, [loadProspect]);

 if (loading) return <LoadingState />;
 if (error) return <ErrorState message={error} onRetry={loadProspect} onBack={() => navigate("/prospects")} />;
 if (!prospect) return <EmptyState onBack={() => navigate("/prospects")} />;

 const score = getScore(prospect);
 const scoreRounded = Math.round(score);
 const label = String(prospect.label || prospect.stage || "COLD").toUpperCase();
 const labelTokens = getLabelTokens(label);
 const scoreColor = getScoreColor(score);
 const confidence = Number(prospect.confidence_factor ?? 0);
 const confidencePct = Math.round(confidence * 100);
 const companyName = safeText(prospect.company || prospect.name);
 const reportCompanyId = (prospect as any).company_id || routeCompanyId;
 const reportPath = reportCompanyId ? `/company/${reportCompanyId}/report` : "/reports";

 const decisionData = (() => {
 if (label === "HOT") {
 return {
 headline: "Contact commercial recommand?",
 detail: "Ce prospect pr?sente un score ?lev? et des signaux favorables. Pr?parez une approche commerciale personnalis?e ? partir du rapport complet.",
 color: C.hot,
 bg: C.hotBg,
 border: C.hotBorder,
 icon: "",
 badge: "HIGH PRIORITY",
 };
 }
 if (label === "WARM") {
 return {
 headline: "Cible prometteuse ? analyser avant contact",
 detail: "Ce compte pr?sente un potentiel commercial. Consultez le rapport complet avant de pr?parer l?approche.",
 color: C.warm,
 bg: C.warmBg,
 border: C.warmBorder,
 icon: "",
 badge: "TO QUALIFY",
 };
 }
 return {
 headline: "? surveiller ou enrichir avant action",
 detail: "Ce prospect n?est pas encore prioritaire. Il peut n?cessiter davantage de donn?es ou une analyse ult?rieure.",
 color: C.cold,
 bg: C.coldBg,
 border: C.coldBorder,
 icon: "",
 badge: "LOW PRIORITY",
 };
 })();

 
  const missing = "Non disponible";

  const consultantAction =
    label === "HOT"
      ? "Contacter rapidement avec un pitch personnalise."
      : label === "WARM"
      ? "Verifier les preuves puis preparer une approche ciblee."
      : "Enrichir les donnees avant de prioriser ce compte.";

  const nextStep =
    label === "HOT"
      ? "Ouvrir le rapport complet, verifier les preuves, puis creer une tache de contact."
      : label === "WARM"
      ? "Analyser les signaux et les problemes publics avant de contacter."
      : "Relancer une discovery ou completer les sources avant action commerciale.";

  const scoreDrivers = [
    {
      label: "ICP Fit",
      value: Number((prospect as any).d1_score ?? 0),
      max: 30,
      color: "#5B8EF7",
      desc: "Adequation avec le profil client cible."
    },
    {
      label: "Need",
      value: Number((prospect as any).d2_score ?? 0),
      max: 25,
      color: "#9B6EF5",
      desc: "Signaux de besoin ou de douleur detectes."
    },
    {
      label: "Capacity",
      value: Number((prospect as any).d3_score ?? 0),
      max: 20,
      color: "#10B981",
      desc: "Capacite commerciale ou organisationnelle."
    },
    {
      label: "Timing",
      value: Number((prospect as any).d4_score ?? 0),
      max: 15,
      color: "#F59E0B",
      desc: "Actualite, croissance ou moment favorable."
    },
    {
      label: "Tech Stack",
      value: Number((prospect as any).d5_score ?? 0),
      max: 10,
      color: "#14B8A6",
      desc: "Technologies, maturite digitale ou signaux techniques."
    },
  ].filter((d) => d.value > 0);

  const proofSignals = [
    hasValue(prospect.nb_signals_total) ? `${safeText(prospect.nb_signals_total)} signaux detectes` : "",
    hasValue((prospect as any).nb_negatif) ? `${safeText((prospect as any).nb_negatif)} signaux negatifs` : "",
    hasValue((prospect as any).top_signal_type) ? `Signal principal: ${safeText((prospect as any).top_signal_type)}` : "",
    hasValue((prospect as any).latest_signal_date) ? `Dernier signal: ${formatDate((prospect as any).latest_signal_date)}` : "",
  ].filter(Boolean);

return (
  <Box className="cf-prospect-details-page cf-consultant-details-page" sx={{ bgcolor: C.bg, minHeight: "100vh", pb: 6 }}>
    <Stack
      direction={{ xs: "column", sm: "row" }}
      justifyContent="space-between"
      alignItems={{ xs: "flex-start", sm: "center" }}
      spacing={1.5}
      sx={{ mb: 3 }}
    >
      <Button
      startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/prospects")}
        sx={{ color: C.muted, fontWeight: 800, fontSize: 13, borderRadius: "12px", px: 1.5 }}
      >
        Retour prospects
      </Button>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button
      variant="outlined"
          startIcon={<RocketLaunchIcon />}
          onClick={() => navigate("/new-discovery")}
          sx={{ borderRadius: "12px", fontWeight: 800, fontSize: 13 }}
        >
          Nouvelle Discovery
        </Button>
        <Button
      variant="contained"
          startIcon={<InsightsIcon />}
          onClick={() => navigate(reportPath)}
          disabled={!reportCompanyId}
          sx={{ borderRadius: "12px", fontWeight: 900, fontSize: 13 }}
        >
          Rapport consultant
        </Button>
      </Stack>
    </Stack>

    <Card className="cf-consultant-decision-card" sx={{ borderRadius: "26px", overflow: "hidden", mb: 3 }}>
      <CardContent sx={{ p: { xs: 3, md: 4 } }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={8}>
            <Stack direction="row" spacing={2.5} alignItems="center">
              <Box className="cf-company-avatar">
                {initials(companyName)}
              </Box>

              <Box flex={1} minWidth={0}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                  <Chip
      label={`${labelTokens.emoji} ${label}`}
                    size="small"
                    sx={{ bgcolor: labelTokens.bg, color: labelTokens.color, border: `1px solid ${labelTokens.border}`, fontWeight: 950 }}
                  />
                  <Chip
      label={decisionData.badge}
                    size="small"
                    sx={{ bgcolor: decisionData.bg, color: decisionData.color, border: `1px solid ${decisionData.border}`, fontWeight: 950 }}
                  />
                  {hasValue(prospect.priority_rank) && (
                    <Chip
      label={`Priorite #${safeText(prospect.priority_rank)}`}
                      size="small"
                      sx={{ bgcolor: "#F5F3FF", color: "#5B21B6", border: "1px solid rgba(109,40,217,0.20)", fontWeight: 950 }}
                    />
                  )}
                </Stack>

                <Typography component="h1" sx={{ fontSize: { xs: 27, md: 38 }, fontWeight: 950, letterSpacing: "-0.05em", lineHeight: 1.05, color: C.text }}>
                  {companyName}
                </Typography>

                <Typography component="div" sx={{ color: C.muted, fontSize: 14, mt: 1, maxWidth: 760 }}>
                  {[prospect.country, prospect.sector || prospect.industry, prospect.employee_bucket]
                    .map(safeText)
                    .filter((v) => v !== "")
                    .join(" ? ") || "Profil entreprise incomplet"}
                </Typography>
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box className="cf-score-panel" sx={{ borderColor: `${scoreColor}30`, bgcolor: `${scoreColor}08` }}>
              <Typography component="div" className="cf-score-label">
                Score commercial
              </Typography>
              <Box sx={{ color: scoreColor }} className="cf-score-number">
                {scoreRounded}<span>/100</span>
              </Box>
              <Typography component="div" className="cf-score-confidence">
                Confiance: {confidencePct > 0 ? `${confidencePct}%` : "non calculee"}
              </Typography>
            </Box>
          </Grid>
        </Grid>

        <Grid container spacing={1.5} sx={{ mt: 3 }}>
          <Grid item xs={12} md={3}>
            <Box className="cf-decision-mini-card">
              <div className="mini-label">Decision</div>
              <div className="mini-value" style={{ color: decisionData.color }}>{decisionData.headline}</div>
            </Box>
          </Grid>
          <Grid item xs={12} md={3}>
            <Box className="cf-decision-mini-card">
              <div className="mini-label">Service conseille</div>
              <div className="mini-value">{safeText(prospect.recommended_service) || "A confirmer dans le rapport"}</div>
            </Box>
          </Grid>
          <Grid item xs={12} md={3}>
            <Box className="cf-decision-mini-card">
              <div className="mini-label">Cluster</div>
              <div className="mini-value">{safeText(prospect.cluster_label) || missing}</div>
            </Box>
          </Grid>
          <Grid item xs={12} md={3}>
            <Box className="cf-decision-mini-card">
              <div className="mini-label">Derniere analyse</div>
              <div className="mini-value">{prospect.computed_at ? formatDate(prospect.computed_at) : missing}</div>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>

    <Grid container spacing={3}>
      <Grid item xs={12} md={7}>
        <Card className="cf-consultant-card">
          <CardContent>
            <SectionTitle icon={<TaskAltIcon />}>Plan d'action consultant</SectionTitle>

            <Box className="cf-action-plan">
              <div>
                <span>01</span>
                <strong>Action immediate</strong>
                <p>{consultantAction}</p>
              </div>
              <div>
                <span>02</span>
                <strong>Pitch a preparer</strong>
                <p>{safeText(prospect.recommended_service) ? `Positionner Confoline sur: ${safeText(prospect.recommended_service)}.` : "Utiliser les problemes et signaux du rapport pour choisir le service le plus pertinent."}</p>
              </div>
              <div>
                <span>03</span>
                <strong>Prochaine etape</strong>
                <p>{nextStep}</p>
              </div>
            </Box>
          </CardContent>
        </Card>

        <Card className="cf-consultant-card" sx={{ mt: 3 }}>
          <CardContent>
            <SectionTitle icon={<InsightsIcon />}>Pourquoi ce score ?</SectionTitle>

            {scoreDrivers.length > 0 ? (
              <Stack spacing={1.4}>
                {scoreDrivers.map((d) => {
                  const pct = Math.max(2, Math.min(100, Math.round((d.value / d.max) * 100)));
                  return (
                    <Box key={d.label} className="cf-score-driver">
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Box>
                          <Typography sx={{ fontWeight: 900, fontSize: 13, color: C.text }}>{d.label}</Typography>
                          <Typography sx={{ fontSize: 12, color: C.muted }}>{d.desc}</Typography>
                        </Box>
                        <Typography sx={{ fontWeight: 950, color: d.color, fontSize: 15 }}>{d.value}/{d.max}</Typography>
                      </Stack>
                      <Box className="cf-driver-bar">
                        <span style={{ width: `${pct}%`, background: d.color }} />
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <Box className="cf-empty-explain">
                Les details D1-D5 ne sont pas disponibles sur cette fiche. Ouvre le rapport consultant pour consulter les dimensions completes du scoring.
              </Box>
            )}
          </CardContent>
        </Card>

        <Card className="cf-consultant-card" sx={{ mt: 3 }}>
          <CardContent>
            <SectionTitle icon={<CategoryIcon />}>Signaux et preuves disponibles</SectionTitle>
            {proofSignals.length > 0 ? (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {proofSignals.map((s) => (
                  <Chip key={s} label={s} size="small" sx={{ fontWeight: 800, bgcolor: "#F8FAFC", border: "1px solid rgba(15,23,42,0.08)" }} />
                ))}
              </Stack>
            ) : (
              <Box className="cf-empty-explain">
                Aucun signal detaille n'est expose sur cette fiche. Le rapport complet contient les articles, commentaires, sources et preuves.
              </Box>
            )}

            <Button
      variant="outlined"
              startIcon={<InsightsIcon />}
              onClick={() => navigate(reportPath)}
              disabled={!reportCompanyId}
              sx={{ mt: 2, borderRadius: "12px", fontWeight: 900 }}
            >
              Voir preuves dans le rapport
            </Button>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={5}>
        <Card className="cf-consultant-card">
          <CardContent>
            <SectionTitle icon={<BusinessIcon />}>Profil rapide entreprise</SectionTitle>
            <InfoRow label="Pays" value={safeText(prospect.country)} />
            <InfoRow label="Secteur" value={safeText(prospect.sector || prospect.industry)} />
            <InfoRow label="Taille" value={safeText(prospect.employee_bucket)} />
            <InfoRow label="Cluster" value={safeText(prospect.cluster_label)} />
            <InfoRow label="Rang" value={hasValue(prospect.priority_rank) ? `#${safeText(prospect.priority_rank)}` : ""} />
            <InfoRow label="Service" value={safeText(prospect.recommended_service)} />

            <Divider sx={{ my: 1.5, borderColor: C.border }} />

            {hasValue(prospect.email) && (
              <InfoRow
      label="Email"
                value={
                  <Stack direction="row" spacing={0.5} alignItems="center" component="a" href={`mailto:${safeText(prospect.email)}`} sx={{ color: C.blue, textDecoration: "none" }}>
                    <EmailIcon sx={{ fontSize: 13 }} />
                    <Box component="span">{safeText(prospect.email)}</Box>
                  </Stack>
                }
              />
            )}

            {hasValue(prospect.phone) && (
              <InfoRow
      label="Telephone"
                value={
                  <Stack direction="row" spacing={0.5} alignItems="center" component="a" href={`tel:${safeText(prospect.phone)}`} sx={{ color: C.blue, textDecoration: "none" }}>
                    <PhoneIcon sx={{ fontSize: 13 }} />
                    <Box component="span">{safeText(prospect.phone)}</Box>
                  </Stack>
                }
              />
            )}

            {hasValue(prospect.website) && (
              <InfoRow
      label="Site web"
                value={
                  <Stack direction="row" spacing={0.4} alignItems="center">
                    <PublicIcon sx={{ fontSize: 12 }} />
                    <Box component="span">{safeText(prospect.website).replace(/^https?:\/\//, "").replace(/\/$/, "")}</Box>
                  </Stack>
                }
                link={prospect.website}
              />
            )}

            {hasValue(prospect.linkedin_url) && (
              <InfoRow
      label="LinkedIn"
                value={
                  <Stack direction="row" spacing={0.4} alignItems="center">
                    <LinkedInIcon sx={{ fontSize: 12 }} />
                    <Box component="span">Voir profil</Box>
                  </Stack>
                }
                link={prospect.linkedin_url}
              />
            )}
          </CardContent>
        </Card>

        <Card className="cf-consultant-card" sx={{ mt: 3 }}>
          <CardContent>
            <SectionTitle icon={<CategoryIcon />}>Actions rapides</SectionTitle>
            <Stack spacing={1.2}>
              <ActionButton label="Ouvrir le rapport consultant" icon={<InsightsIcon />} onClick={() => navigate(reportPath)} />
              <ActionButton label="Ajouter a la Watchlist" icon={<BookmarkAddIcon />} onClick={() => navigate("/watchlist")} />
              <ActionButton label="Creer une tache commerciale" icon={<TaskAltIcon />} onClick={() => navigate("/tasks")} />
              <ActionButton label="Relancer une Discovery" icon={<TravelExploreIcon />} onClick={() => navigate("/new-discovery")} />
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  </Box>
);
}





