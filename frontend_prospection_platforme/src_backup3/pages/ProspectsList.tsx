// src/pages/ProspectsList.tsx ?? import * as React from "react";
import {
 Box,
 Card,
 CardContent,
 Chip,
 Stack,
 Typography,
 Button,
 TextField,
 FormControl,
 InputLabel,
 Select,
 MenuItem,
 Table,
 TableHead,
 TableRow,
 TableCell,
 TableBody,
 LinearProgress,
 Skeleton,
 Alert,
 InputAdornment,
 IconButton,
 Tooltip,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/Search";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import AssessmentIcon from "@mui/icons-material/Assessment";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import AcUnitIcon from "@mui/icons-material/AcUnit";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import BusinessIcon from "@mui/icons-material/Business";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import HistoryIcon from "@mui/icons-material/History";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import useProspects from "../hooks/useProspects";
import type { Prospect } from "../types/Prospect";
import { useNavigate } from "react-router-dom";

// Design Tokens (cohrent avec Theme.ts) ?? const T = {
 bg0: "#f8f9fc",
 bg1: "#f1f3f7",
 bg2: "#ffffff",
 bg3: "#f4f5f8",
 bg4: "#eceef2",
 border0: "rgba(0,0,0,0.04)",
 border1: "rgba(0,0,0,0.07)",
 border2: "rgba(0,0,0,0.11)",
 border3: "rgba(0,0,0,0.18)",
 text0: "#0f1117",
 text1: "#4b5563",
 text2: "#9ca3af",
 accent: "#6366f1",
 accentLt: "#4f46e5",
 green: "#16a34a",
 greenLt: "#15803d",
 amber: "#d97706",
 amberLt: "#b45309",
 red: "#dc2626",
 redLt: "#b91c1c",
};

// Label helpers
  type LabelKey = "HOT" | "WARM" | "COLD" | string;

function normalizeLabel(raw?: string | null): LabelKey {
 if (!raw) return "COLD";
 const u = raw.toUpperCase();
 if (u === "HOT") return "HOT";
 if (u === "WARM") return "WARM";
 return "COLD";
}

const LABEL_CONFIG: Record<string, {
 color: string; bg: string; border: string; icon: React.ReactElement; text: string;
}> = {
 HOT: {
 color: "#ff7043",
 bg: "rgba(255,112,67,0.12)",
 border: "rgba(255,112,67,0.3)",
 icon: <WhatshotIcon sx={{ fontSize: 12 }} />,
 text: "HOT",
 },
 WARM: {
 color: T.amberLt,
 bg: alpha(T.amber, 0.12),
 border: alpha(T.amber, 0.3),
 icon: <WaterDropIcon sx={{ fontSize: 12 }} />,
 text: "WARM",
 },
 COLD: {
 color: "#64b5f6",
 bg: "rgba(100,181,246,0.10)",
 border: "rgba(100,181,246,0.25)",
 icon: <AcUnitIcon sx={{ fontSize: 12 }} />,
 text: "COLD",
 },
};

function getLabelCfg(label: LabelKey) {
 return LABEL_CONFIG[normalizeLabel(label)]  LABEL_CONFIG["COLD"];
}

function LabelBadge({ label }: { label: string }) {
 const cfg = getLabelCfg(label);
 return (
 <Box
      component="span"
 sx={{
 display: "inline-flex",
 alignItems: "center",
 gap: "4px",
 px: "7px",
 py: "2px",
 borderRadius: "5px",
 fontSize: "0.6rem",
 fontWeight: 700,
 letterSpacing: "0.08em",
 textTransform: "uppercase",
 color: cfg.color,
 background: cfg.bg,
 border: `1px solid ${cfg.border}`,
 lineHeight: 1,
 }}
 >
 {cfg.icon}
 {cfg.text}
 </Box>
 );
}

// Score bar ?? function ScoreBar({ score, label }: { score: number; label: string }) {
 const norm = normalizeLabel(label);
 const barColor =
 norm === "HOT" ? "#ff7043" :
 norm === "WARM" ? T.amberLt :
 "#64b5f6";
 const value = isNaN(score) ? 0 : Math.min(Math.max(score, 0), 100);
 return (
 <Stack spacing={0.5} sx={{ minWidth: 80 }}>
 <Stack direction="row" justifyContent="space-between" alignItems="center">
 <Typography sx={{ fontSize: "0.8rem", fontWeight: 700, color: T.text0, lineHeight: 1 }}>
 {value > 0 ? value : ""}
 </Typography>
 {value > 0 && (
 <Typography sx={{ fontSize: "0.625rem", color: T.text2, lineHeight: 1 }}>/100</Typography>
 )}
 </Stack>
 {value > 0 && (
 <Box sx={{ height: 3, borderRadius: 999, background: "rgba(0,0,0,0.08)", overflow: "hidden" }}>
 <Box
      sx={{
 height: "100%",
 width: `${value}%`,
 borderRadius: 999,
 background: barColor,
 boxShadow: `0 0 6px ${barColor}60`,
 }}
 />
 </Box>
 )}
 </Stack>
 );
}

// KPI Card ?? function KpiCard({
 label, value, sub, accentColor, icon,
}: {
 label: string; value: string | number; sub?: string;
 accentColor?: string; icon?: React.ReactElement;
}) {
 const color = accentColor ?? T.accentLt;
 return (
 <Card
      sx={{
 flex: 1,
 minWidth: 130,
 background: T.bg2,
 border: `1px solid ${T.border1}`,
 position: "relative",
 overflow: "hidden",
 "&::before": {
 content: '""',
 position: "absolute",
 top: 0, left: 0, right: 0,
 height: "2px",
 background: color,
 opacity: 0.7,
 },
 }}
 >
 <CardContent sx={{ p: "14px !important" }}>
 <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
 <Box>
 <Typography sx={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: T.text2, mb: 0.5 }}>
 {label}
 </Typography>
 <Typography sx={{ fontSize: "1.5rem", fontWeight: 700, color: T.text0, lineHeight: 1, letterSpacing: "-0.03em" }}>
 {value}
 </Typography>
 {sub && (
 <Typography sx={{ fontSize: "0.65rem", color: T.text2, mt: 0.5 }}>{sub}</Typography>
 )}
 </Box>
 {icon && (
 <Box sx={{ color, opacity: 0.7, "& svg": { fontSize: 20 } }}>{icon}</Box>
 )}
 </Stack>
 </CardContent>
 </Card>
 );
}

// Skeleton loading ?? function TableSkeleton() {
 return (
 <>
 {Array.from({ length: 7 }).map((_, i) => (
 <TableRow key={i}>
 {Array.from({ length: 7 }).map((__, j) => (
 <TableCell key={j}>
 <Skeleton variant="text" width={j === 0 ? 140 : j === 2 ? 60 : 80} height={16} sx={{ bgcolor: "rgba(0,0,0,0.07)" }} />
 </TableCell>
 ))}
 </TableRow>
 ))}
 </>
 );
}

// Empty State ?? function EmptyState({ onLaunch, onHistory }: { onLaunch: () => void; onHistory: () => void }) {
 return (
 <Box
      sx={{
 display: "flex",
 flexDirection: "column",
 alignItems: "center",
 justifyContent: "center",
 py: 10,
 px: 4,
 textAlign: "center",
 }}
 >
 <Box
      sx={{
 width: 64,
 height: 64,
 borderRadius: "16px",
 background: alpha(T.accent, 0.1),
 border: `1px solid ${alpha(T.accent, 0.2)}`,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 mb: 3,
 color: T.accentLt,
 }}
 >
 <BusinessIcon sx={{ fontSize: 28 }} />
 </Box>
 <Typography variant="h5" sx={{ fontWeight: 700, color: T.text0, mb: 1 }}>
 No prospects yet
 </Typography>
 <Typography sx={{ color: T.text2, fontSize: "0.8rem", maxWidth: 360, mb: 4, lineHeight: 1.7 }}>
 Lancez votre premi?re discovery pour g?n?rer des prospects scor?s par IA et identifier les meilleures opportunit?s commerciales.
 </Typography>
 <Stack direction="row" spacing={1.5} justifyContent="center">
 <Button
      variant="contained"
 startIcon={<RocketLaunchIcon />}
 onClick={onLaunch}
 sx={{ fontWeight: 600 }}
 >
 Launch New Discovery
 </Button>
 <Button
      variant="outlined"
 startIcon={<HistoryIcon />}
 onClick={onHistory}
 >
 View History
 </Button>
 </Stack>
 </Box>
 );
}

// Main Page
  const SORT_OPTIONS = [
 { value: "score_desc", label: "Score le plus ?lev?" },
 { value: "score_asc", label: "Score le plus faible" },
 { value: "date_desc", label: "Analyse la plus r?cente" },
 { value: "name_asc", label: "Nom entreprise A-Z" },
] as const;

type SortKey = typeof SORT_OPTIONS[number]["value"];

export default function ProspectsList() {
 const navigate = useNavigate();
 const { prospects, loading, error, refresh } = useProspects();

 const [query, setQuery] = React.useState("");
 const [label, setLabel] = React.useState<"ALL" | "HOT" | "WARM" | "COLD">("ALL");
 const [sector, setSecteur] = React.useState("ALL");
 const [country, setPays] = React.useState("ALL");
 const [sort, setSort] = React.useState<SortKey>("score_desc");

 // Dynamic filter options from real data
  const sectors = React.useMemo(() => {
 const set = new Set<string>();
 prospects.forEach((p) => { if (p.sector) set.add(p.sector); });
 return ["ALL", ...Array.from(set).sort()];
 }, [prospects]);

 const countries = React.useMemo(() => {
 const set = new Set<string>();
 prospects.forEach((p) => { if (p.country) set.add(p.country); });
 return ["ALL", ...Array.from(set).sort()];
 }, [prospects]);

 // KPI calculations
  const kpis = React.useMemo(() => {
 const hot = prospects.filter((p) => normalizeLabel(p.label) === "HOT").length;
 const warm = prospects.filter((p) => normalizeLabel(p.label) === "WARM").length;
 const cold = prospects.filter((p) => normalizeLabel(p.label) === "COLD").length;
 const scores = prospects.map((p) => p.final_score ?? p.score ?? 0).filter((s) => s > 0);
 const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
 const signals = prospects.reduce((acc, p) => acc + (p.nb_signals_total ?? 0), 0);
 return { total: prospects.length, hot, warm, cold, avg, signals };
 }, [prospects]);

 // Filtered + sorted
  const filtered = React.useMemo(() => {
 const q = query.trim().toLowerCase();
 let list = prospects.filter((p) => {
 if (q) {
 const match =
 p.company?.toLowerCase().includes(q) ||
 p.country?.toLowerCase().includes(q) ||
 p.industry?.toLowerCase().includes(q) ||
 p.sector?.toLowerCase().includes(q) ||
 p.recommended_service?.toLowerCase().includes(q);
 if (!match) return false;
 }
 if (label !== "ALL" && normalizeLabel(p.label) !== label) return false;
 if (sector !== "ALL" && p.sector !== sector) return false;
 if (country !== "ALL" && p.country !== country) return false;
 return true;
 });

 list = [...list].sort((a, b) => {
 if (sort === "score_desc") return (b.final_score ?? b.score ?? 0) - (a.final_score ?? a.score ?? 0);
 if (sort === "score_asc") return (a.final_score ?? a.score ?? 0) - (b.final_score ?? b.score ?? 0);
 if (sort === "date_desc") return new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime();
 if (sort === "name_asc") return (a.company ?? "").localeCompare(b.company ?? "");
 return 0;
 });

 return list;
 }, [prospects, query, label, sector, country, sort]);

 // Helpers
  function fmt(p: Prospect): string {
 const d = p.computed_at ?? p.updatedAt;
 if (!d) return "";
 try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
 catch { return ""; }
 }

 return (
 <Box className="cf-prospects-page" sx={{ pb: 6 }}>

 {/* Hero Section */}
 <Box
      sx={{
 position: "relative",
 borderRadius: "12px",
 background: `linear-gradient(135deg, ${T.bg3} 0%, ${T.bg2} 100%)`,
 border: `1px solid ${T.border1}`,
 p: { xs: "24px 20px", md: "32px 36px" },
 mb: 3,
 overflow: "hidden",
 "&::after": {
 content: '""',
 position: "absolute",
 right: -80,
 top: -80,
 width: 320,
 height: 320,
 borderRadius: "50%",
 background: `radial-gradient(circle, ${alpha(T.accent, 0.08)} 0%, transparent 70%)`,
 pointerEvents: "none",
 },
 }}
 >
 <Stack
      direction={{ xs: "column", md: "row" }}
 justifyContent="space-between"
 alignItems={{ xs: "flex-start", md: "center" }}
 spacing={3}
 >
 <Box>
 <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
 <Box
      sx={{
 width: 36,
 height: 36,
 borderRadius: "9px",
 background: alpha(T.accent, 0.14),
 border: `1px solid ${alpha(T.accent, 0.25)}`,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 color: T.accentLt,
 }}
 >
 <TrendingUpIcon sx={{ fontSize: 18 }} />
 </Box>
 <Typography
      sx={{
 fontSize: "1.5rem",
 fontWeight: 700,
 color: T.text0,
 letterSpacing: "-0.03em",
 lineHeight: 1,
 }}
 >
 Prospects
 </Typography>
 </Stack>
 <Typography sx={{ color: T.text2, fontSize: "0.8rem", mb: 2, lineHeight: 1.6, maxWidth: 480 }}>
 Analysez, filtrez et priorisez les entreprises selon leur score commercial, leur label et les signaux d?tect?s.
 </Typography>
 {/* Quick stats inline */}
 <Stack direction="row" spacing={2} flexWrap="wrap">
 {[
 { label: "Total", value: kpis.total, color: T.text1 },
 { label: "HOT", value: kpis.hot, color: "#ff7043" },
 { label: "WARM", value: kpis.warm, color: T.amberLt },
 { label: "COLD", value: kpis.cold, color: "#64b5f6" },
 ].map((s) => (
 <Box key={s.label} sx={{ textAlign: "center" }}>
 <Typography sx={{ fontSize: "1.1rem", fontWeight: 700, color: s.color, lineHeight: 1, letterSpacing: "-0.02em" }}>
 {loading ? "" : s.value}
 </Typography>
 <Typography sx={{ fontSize: "0.6rem", color: T.text2, textTransform: "uppercase", letterSpacing: "0.07em" }}>
 {s.label}
 </Typography>
 </Box>
 ))}
 </Stack>
 </Box>

 <Stack direction="row" spacing={1.5} flexShrink={0}>
 <Button
      variant="outlined"
 startIcon={<AssessmentIcon />}
 onClick={() => navigate("/reports")}
 size="small"
 >
 View Reports
 </Button>
 <Button
      variant="contained"
 startIcon={<RocketLaunchIcon />}
 onClick={() => navigate("/new-discovery")}
 size="small"
 sx={{ fontWeight: 600 }}
 >
 New Discovery
 </Button>
 </Stack>
 </Stack>
 </Box>

 {/* KPI Row */}
 <Stack direction="row" spacing={1.5} sx={{ mb: 3, flexWrap: "wrap", gap: 1.5 }}>
 <KpiCard
      label="Total Prospects"
 value={loading ? "" : kpis.total}
 icon={<BusinessIcon />}
 accentColor={T.accentLt}
 />
 <KpiCard
      label="HOT Prospects"
 value={loading ? "" : kpis.hot}
 sub="Priorit? leads"
 icon={<WhatshotIcon />}
 accentColor="#ff7043"
 />
 <KpiCard
      label="WARM Prospects"
 value={loading ? "" : kpis.warm}
 icon={<WaterDropIcon />}
 accentColor={T.amberLt}
 />
 <KpiCard
      label="COLD Prospects"
 value={loading ? "" : kpis.cold}
 icon={<AcUnitIcon />}
 accentColor="#64b5f6"
 />
 <KpiCard
      label="Average Score"
 value={loading ? "" : kpis.avg > 0 ? `${kpis.avg}` : ""}
 sub="Out of 100"
 icon={<TrendingUpIcon />}
 accentColor={T.greenLt}
 />
 <KpiCard
      label="Total Signaux"
 value={loading ? "" : kpis.signals > 0 ? kpis.signals.toLocaleString() : ""}
 sub="Detected"
 icon={<SignalCellularAltIcon />}
 accentColor={T.accentLt}
 />
 </Stack>

 {/* Error State */}
 {error && (
 <Alert
      severity="error"
 sx={{ mb: 2, borderRadius: "8px" }}
 action={
 <Button size="small" onClick={refresh} color="inherit" startIcon={<RefreshIcon />}>
 Retry
 </Button>
 }
 icon={<ErrorOutlineIcon />}
 >
 <strong>Failed to load prospects.</strong>{" "}
 <Typography component="span" sx={{ fontSize: "0.8rem", color: "inherit" }}>
 {error}
 </Typography>
 </Alert>
 )}

 {/* Main Card */}
 <Card sx={{ background: T.bg2, border: `1px solid ${T.border1}` }}>

 {/* Toolbar */}
 <Box sx={{ p: "14px 16px", borderBottom: `1px solid ${T.border1}` }}>
 <Stack
      direction={{ xs: "column", md: "row" }}
 spacing={1.5}
 alignItems={{ xs: "stretch", md: "center" }}
 >
 {/* Search */}
 <TextField
      size="small"
 placeholder="Rechercher entreprise, secteur, pays ou service"
 value={query}
 onChange={(e) => setQuery(e.target.value)}
 InputProps={{
 startAdornment: (
 <InputAdornment position="start">
 <SearchIcon sx={{ fontSize: 16, color: T.text2 }} />
 </InputAdornment>
 ),
 }}
 sx={{ flex: 1, minWidth: 220 }}
 />

 {/* Label filter */}
 <FormControl size="small" sx={{ minWidth: 120 }}>
 <InputLabel>Priorit?</InputLabel>
 <Select value={label} label="Priorit?" onChange={(e) => setLabel(e.target.value as any)}>
 <MenuItem value="ALL">Tous les labels</MenuItem>
 <MenuItem value="HOT">
 <Stack direction="row" alignItems="center" spacing={1}>
 <WhatshotIcon sx={{ fontSize: 14, color: "#ff7043" }} />
 <span>HOT</span>
 </Stack>
 </MenuItem>
 <MenuItem value="WARM">
 <Stack direction="row" alignItems="center" spacing={1}>
 <WaterDropIcon sx={{ fontSize: 14, color: T.amberLt }} />
 <span>WARM</span>
 </Stack>
 </MenuItem>
 <MenuItem value="COLD">
 <Stack direction="row" alignItems="center" spacing={1}>
 <AcUnitIcon sx={{ fontSize: 14, color: "#64b5f6" }} />
 <span>COLD</span>
 </Stack>
 </MenuItem>
 </Select>
 </FormControl>

 {/* Secteur filter */}
 {sectors.length > 2 && (
 <FormControl size="small" sx={{ minWidth: 160 }}>
 <InputLabel>Secteur</InputLabel>
 <Select value={sector} label="Secteur" onChange={(e) => setSecteur(e.target.value)}>
 {sectors.map((s) => (
 <MenuItem key={s} value={s}>{s === "ALL" ? "All Secteurs" : s}</MenuItem>
 ))}
 </Select>
 </FormControl>
 )}

 {/* Pays filter */}
 {countries.length > 2 && (
 <FormControl size="small" sx={{ minWidth: 140 }}>
 <InputLabel>Pays</InputLabel>
 <Select value={country} label="Pays" onChange={(e) => setPays(e.target.value)}>
 {countries.map((c) => (
 <MenuItem key={c} value={c}>{c === "ALL" ? "Tous les pays" : c}</MenuItem>
 ))}
 </Select>
 </FormControl>
 )}

 {/* Sort */}
 <FormControl size="small" sx={{ minWidth: 160 }}>
 <InputLabel>Trier par</InputLabel>
 <Select value={sort} label="Trier par" onChange={(e) => setSort(e.target.value as SortKey)}>
 {SORT_OPTIONS.map((o) => (
 <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
 ))}
 </Select>
 </FormControl>

 {/* Refresh + results count */}
 <Stack direction="row" alignItems="center" spacing={1} flexShrink={0}>
 <Tooltip title="Refresh">
 <IconButton size="small" onClick={refresh} disabled={loading}>
 <RefreshIcon sx={{ fontSize: 16 }} />
 </IconButton>
 </Tooltip>
 {!loading && (
 <Chip
      size="small"
 label={`${filtered.length} result${filtered.length !== 1 ? "s" : ""}`}
 sx={{ height: 22, fontSize: "0.65rem", fontWeight: 600 }}
 />
 )}
 </Stack>
 </Stack>
 </Box>

 {/* Loading bar */}
 {loading && <LinearProgress sx={{ height: 2 }} />}

 {/* Table */}
 <Box sx={{ overflowX: "auto" }}>
 <Table sx={{ minWidth: 900 }}>
 <TableHead>
 <TableRow>
 <TableCell sx={{ pl: "20px" }}>Entreprise</TableCell>
 <TableCell>Score</TableCell>
 <TableCell>Priorit?</TableCell>
 <TableCell>Secteur / Pays</TableCell>
 <TableCell>Service recommand?</TableCell>
 <TableCell align="center">Signaux</TableCell>
 <TableCell>Date d?analyse</TableCell>
 <TableCell align="right" sx={{ pr: "20px" }}>Actions</TableCell>
 </TableRow>
 </TableHead>

 <TableBody>
 {/* Loading skeletons */}
 {loading && <TableSkeleton />}

 {/* Real rows */}
 {!loading && filtered.map((p: Prospect) => {
 const score = p.final_score ?? p.score ?? 0;
 const lbl = p.label ?? p.stage ?? "COLD";
 return (
 <TableRow
      key={p.id}
 hover ?? sx={{
 cursor: "pointer",
 "&:hover .action-btns": { opacity: 1 },
 "&:hover": { background: "rgba(0,0,0,0.02)" },
 }}
 onClick={() => navigate(`/prospects/${p.id}`)}
 >
 {/* Entreprise */}
 <TableCell sx={{ pl: "20px" }}>
 <Stack direction="row" alignItems="center" spacing={1.5}>
 <Box
      sx={{
 width: 32,
 height: 32,
 borderRadius: "8px",
 background: alpha(T.accent, 0.1),
 border: `1px solid ${alpha(T.accent, 0.2)}`,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 flexShrink: 0,
 color: T.accentLt,
 fontSize: "0.75rem",
 fontWeight: 700,
 }}
 >
 {(p.company ?? "?")[0]?.toUpperCase()}
 </Box>
 <Box>
 <Typography sx={{ fontSize: "0.8125rem", fontWeight: 700, color: T.text0, lineHeight: 1.3 }}>
 {p.company || ""}
 </Typography>
 {p.website && (
 <Typography
      component="a"
 href={p.website}
 target="_blank"
 rel="noopener noreferrer"
 onClick={(e) => e.stopPropagation()}
 sx={{
 fontSize: "0.65rem",
 color: T.text2,
 textDecoration: "none",
 "&:hover": { color: T.accentLt },
 }}
 >
 {p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
 </Typography>
 )}
 </Box>
 </Stack>
 </TableCell>

 {/* Score */}
 <TableCell>
 <ScoreBar score={score} label={lbl} />
 </TableCell>

 {/* Label */}
 <TableCell>
 <LabelBadge label={lbl} />
 </TableCell>

 {/* Secteur / Pays */}
 <TableCell>
 <Typography sx={{ fontSize: "0.8rem", color: T.text0, lineHeight: 1.3 }}>
 {p.sector || p.industry || ""}
 </Typography>
 {p.country && (
 <Typography sx={{ fontSize: "0.68rem", color: T.text2, lineHeight: 1.3 }}>
 {p.country}
 </Typography>
 )}
 </TableCell>

 {/* Recommended service */}
 <TableCell>
 {p.recommended_service ? (
 <Chip
      size="small"
 label={p.recommended_service}
 sx={{
 height: 20,
 fontSize: "0.6rem",
 fontWeight: 600,
 background: alpha(T.accent, 0.1),
 color: T.accentLt,
 border: `1px solid ${alpha(T.accent, 0.2)}`,
 maxWidth: 160,
 "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" },
 }}
 />
 ) : (
 <Typography sx={{ fontSize: "0.75rem", color: T.text2 }}></Typography>
 )}
 </TableCell>

 {/* Signaux */}
 <TableCell align="center">
 {p.nb_signals_total != null ? (
 <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
 <SignalCellularAltIcon sx={{ fontSize: 13, color: T.text2 }} />
 <Typography sx={{ fontSize: "0.8rem", fontWeight: 600, color: T.text1 }}>
 {p.nb_signals_total}
 </Typography>
 </Stack>
 ) : (
 <Typography sx={{ fontSize: "0.75rem", color: T.text2 }}></Typography>
 )}
 </TableCell>

 {/* Date */}
 <TableCell>
 <Typography sx={{ fontSize: "0.75rem", color: T.text2 }}>
 {fmt(p)}
 </Typography>
 </TableCell>

 {/* Actions */}
 <TableCell align="right" sx={{ pr: "16px" }}>
 <Stack
      direction="row"
 spacing={0.75}
 justifyContent="flex-end"
 className="action-btns"
 sx={{ opacity: 0.4, transition: "opacity 0.15s" }}
 onClick={(e) => e.stopPropagation()}
 >
 <Tooltip title="View Details">
 <Button
      size="small"
 variant="outlined"
 onClick={() => navigate(`/prospects/${p.id}`)}
 sx={{ minWidth: 0, px: 1, py: 0.5, fontSize: "0.65rem", height: 26 }}
 endIcon={<ArrowForwardIcon sx={{ fontSize: "12px !important" }} />}
 >
 Details
 </Button>
 </Tooltip>
 <Tooltip title="Open Entreprise Report">
 <Button
      size="small"
 variant="contained"
 onClick={() => navigate(`/company/${p.company_id}/report`)}
 sx={{ minWidth: 0, px: 1, py: 0.5, fontSize: "0.65rem", height: 26 }}
 endIcon={<OpenInNewIcon sx={{ fontSize: "11px !important" }} />}
 >
 Report
 </Button>
 </Tooltip>
 </Stack>
 </TableCell>
 </TableRow>
 );
 })}

 {/* Empty state (inside table) */}
 {!loading && filtered.length === 0 && !error && (
 <TableRow>
 <TableCell colSpan={8} sx={{ border: "none", p: 0 }}>
 <EmptyState
      onLaunch={() => navigate("/new-discovery")}
 onHistory={() => navigate("/history")}
 />
 </TableCell>
 </TableRow>
 )}
 </TableBody>
 </Table>
 </Box>

 {/* Footer count */}
 {!loading && filtered.length > 0 && (
 <Box
      sx={{
 px: "20px",
 py: "10px",
 borderTop: `1px solid ${T.border0}`,
 display: "flex",
 justifyContent: "space-between",
 alignItems: "center",
 }}
 >
 <Typography sx={{ fontSize: "0.7rem", color: T.text2 }}>
 Affichage de <strong style={{ color: T.text1 }}>{filtered.length}</strong> of{" "}
 <strong style={{ color: T.text1 }}>{kpis.total}</strong> prospects
 </Typography>
 <Button
      size="small"
 variant="text"
 startIcon={<HistoryIcon />}
 onClick={() => navigate("/history")}
 sx={{ fontSize: "0.7rem" }}
 >
 View History
 </Button>
 </Box>
 )}
 </Card>
 </Box>
 );
}


