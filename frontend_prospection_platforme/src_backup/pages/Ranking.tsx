// src/pages/Ranging.tsx "” Priority Targets Ranking ?? import React, { useMemo, useState } from "react";
import {
  Box, Card, CardContent, Typography, Stack, TextField, InputAdornment,
  Button, Table, TableHead, TableRow, TableCell, TableBody,
  FormControl, InputLabel, Select, MenuItem, Chip, Skeleton,
  Alert, IconButton, Tooltip, LinearProgress,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import SearchIcon ?? from "@mui/icons-material/Search";
import RocketLaunchIcon ?? from "@mui/icons-material/RocketLaunch";
import PeopleAltIcon ?? from "@mui/icons-material/PeopleAlt";
import RefreshIcon ?? from "@mui/icons-material/Refresh";
import OpenInNewIcon ?? from "@mui/icons-material/OpenInNew";
import ArrowForwardIcon ?? from "@mui/icons-material/ArrowForward";
import WhatshotIcon ?? from "@mui/icons-material/Whatshot";
import WaterDropIcon ?? from "@mui/icons-material/WaterDrop";
import AcUnitIcon ?? from "@mui/icons-material/AcUnit";
import TrendingUpIcon ?? from "@mui/icons-material/TrendingUp";
import EmojiEventsIcon ?? from "@mui/icons-material/EmojiEvents";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import BusinessIcon ?? from "@mui/icons-material/Business";
import BoltIcon ?? from "@mui/icons-material/Bolt";
import HistoryIcon ?? from "@mui/icons-material/History";
import ErrorOutlineIcon ?? from "@mui/icons-material/ErrorOutline";
import { useNavigate } from "react-router-dom";
import useProspects from "../hooks/useProspects";
import type { Prospect } from "../types/Prospect";

// â”€â”€ Design tokens (light) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const L = {
  bg:        "#f5f6fa",
  white:     "#ffffff",
  border:    "rgba(0,0,0,0.07)",
  borderMd:  "rgba(0,0,0,0.11)",
  text0:     "#0f1117",
  text1:     "#374151",
  text2:     "#6b7280",
  text3:     "#9ca3af",
  accent:    "#6254e8",
  accentLt:  "#7c6ff7",
  accentBg:  "rgba(98,84,232,0.08)",
  accentBd:  "rgba(98,84,232,0.18)",
  hot:       "#f97316",
  hotBg:     "rgba(249,115,22,0.08)",
  hotBd:     "rgba(249,115,22,0.22)",
  warm:      "#d97706",
  warmBg:    "rgba(217,119,6,0.08)",
  warmBd:    "rgba(217,119,6,0.22)",
  cold:      "#3b82f6",
  coldBg:    "rgba(59,130,246,0.08)",
  coldBd:    "rgba(59,130,246,0.22)",
  green:     "#16a34a",
  greenBg:   "rgba(22,163,74,0.08)",
};

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function normalizeLabel(raw?: string | null): "HOT" | "WARM" | "COLD" {
  const u = (raw ?? "").toUpperCase();
  if (u === "HOT") ?? return "HOT";
  if (u === "WARM") return "WARM";
  return "COLD";
}

function labelWeight(l: string): number {
  if (l === "HOT") ?? return 3;
  if (l === "WARM") return 2;
  return 1;
}

function getScore(p: Prospect): number {
  const s = p.final_score ?? p.score ?? 0;
  return isNaN(s) ? 0 : s;
}

function fmt(p: Prospect): string {
  const d = p.computed_at ?? p.updatedAt;
  if (!d) return ""”";
  try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return ""”"; }
}

// â”€â”€ Sub-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function LabelBadge({ label }: { label: string }) {
  const n = normalizeLabel(label);
  const cfg = n === "HOT"
    ? { color: L.hot,  bg: L.hotBg,  bd: L.hotBd,  icon: <WhatshotIcon sx={{ fontSize: 11 }} /> }
    : n === "WARM"
    ? { color: L.warm, bg: L.warmBg, bd: L.warmBd, icon: <WaterDropIcon sx={{ fontSize: 11 }} /> }
    : { color: L.cold, bg: L.coldBg, bd: L.coldBd, icon: <AcUnitIcon ?? sx={{ fontSize: 11 }} /> };
  return (
    <Box component="span" sx={{
      display: "inline-flex", alignItems: "center", gap: "3px",
      px: "7px", py: "2px", borderRadius: "5px",
      fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.07em",
      textTransform: "uppercase", color: cfg.color,
      background: cfg.bg, border: `1px solid ${cfg.bd}`, lineHeight: 1,
    }}>
      {cfg.icon}{n}
    </Box>
  );
}

function ActionRec({ label }: { label: string }) {
  const n = normalizeLabel(label);
  if (n === "HOT") ?? return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: "4px",
      px: "7px", py: "2px", borderRadius: "5px", fontSize: "0.6rem", fontWeight: 600,
      color: L.hot, background: L.hotBg, border: `1px solid ${L.hotBd}`, lineHeight: 1 }}>
      <BoltIcon sx={{ fontSize: 11 }} /> Immediate outreach
    </Box>
  );
  if (n === "WARM") return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: "4px",
      px: "7px", py: "2px", borderRadius: "5px", fontSize: "0.6rem", fontWeight: 600,
      color: L.warm, background: L.warmBg, border: `1px solid ${L.warmBd}`, lineHeight: 1 }}>
      <TrendingUpIcon sx={{ fontSize: 11 }} /> Follow-up &amp; enrich
    </Box>
  );
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: "4px",
      px: "7px", py: "2px", borderRadius: "5px", fontSize: "0.6rem", fontWeight: 600,
      color: L.text3, background: "rgba(0,0,0,0.04)", border: `1px solid ${L.border}`, lineHeight: 1 }}>
      <AcUnitIcon sx={{ fontSize: 11 }} /> Monitor later
    </Box>
  );
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const n = normalizeLabel(label);
  const color = n === "HOT" ? L.hot : n === "WARM" ? L.warm : L.cold;
  const v = Math.min(Math.max(score, 0), 100);
  return (
    <Stack spacing={0.4} sx={{ minWidth: 72 }}>
      <Stack direction="row" alignItems="baseline" spacing={0.4}>
        <Typography sx={{ fontSize: "0.85rem", fontWeight: 800, color: L.text0, lineHeight: 1 }}>
          {v > 0 ? v : ""”"}
        </Typography>
        {v > 0 && <Typography sx={{ fontSize: "0.58rem", color: L.text3 }}>/100</Typography>}
      </Stack>
      {v > 0 && (
        <Box sx={{ height: 3, borderRadius: 999, background: "rgba(0,0,0,0.07)", overflow: "hidden" }}>
          <Box sx={{ height: "100%", width: `${v}%`, borderRadius: 999, background: color,
            boxShadow: `0 0 5px ${color}50` }} />
        </Box>
      )}
    </Stack>
  );
}

function KpiCard({ label, value, sub, color, icon }: {
  label: string; value: string | number; sub?: string;
  color?: string; icon?: React.ReactElement;
}) {
  const c = color ?? L.accent;
  return (
    <Card sx={{ flex: 1, minWidth: 130, background: L.white, border: `1px solid ${L.border}`,
      boxShadow: "0 1px 4px rgba(0,0,0,0.05)", position: "relative", overflow: "hidden",
      "&::before": { content: '""', position: "absolute", top: 0, left: 0, right: 0,
        height: "2px", background: c, opacity: 0.8 } }}>
      <CardContent sx={{ p: "14px !important" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography sx={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.08em",
              textTransform: "uppercase", color: L.text3, mb: 0.5 }}>{label}</Typography>
            <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, color: L.text0,
              lineHeight: 1, letterSpacing: "-0.03em" }}>{value}</Typography>
            {sub && <Typography sx={{ fontSize: "0.62rem", color: L.text3, mt: 0.4 }}>{sub}</Typography>}
          </Box>
          {icon && <Box sx={{ color: c, opacity: 0.65, "& svg": { fontSize: 20 } }}>{icon}</Box>}
        </Stack>
      </CardContent>
    </Card>
  );
}

// â”€â”€ Top 3 podium card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PodiumCard({ p, rank }: { p: Prospect; rank: number }) {
  const navigate = useNavigate();
  const score = getScore(p);
  const lbl = p.label ?? p.stage ?? "COLD";
  const n = normalizeLabel(lbl);
  const gold   = rank === 1;
  const silver = rank === 2;
  const accentC = gold ? "#f59e0b" : silver ? "#94a3b8" : "#cd7f32";
  const accentBg = gold ? "rgba(245,158,11,0.07)" : silver ? "rgba(148,163,184,0.07)" : "rgba(205,127,50,0.07)";
  return (
    <Card sx={{ flex: 1, minWidth: 180, maxWidth: 240, background: L.white,
      border: `1px solid ${L.border}`, boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
      position: "relative", overflow: "hidden",
      "&::before": { content: '""', position: "absolute", top: 0, left: 0, right: 0,
        height: "3px", background: accentC } }}>
      <CardContent sx={{ p: "14px !important" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
          <Box sx={{ width: 28, height: 28, borderRadius: "8px", background: accentBg,
            border: `1px solid ${accentC}30`, display: "flex", alignItems: "center",
            justifyContent: "center" }}>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 800, color: accentC }}>#{rank}</Typography>
          </Box>
          <LabelBadge label={lbl} />
        </Stack>

        <Typography sx={{ fontSize: "0.85rem", fontWeight: 800, color: L.text0,
          mb: 0.3, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {p.company}
        </Typography>
        {p.country && (
          <Typography sx={{ fontSize: "0.65rem", color: L.text3, mb: 1 }}>
            {p.country}{p.sector ? ` . ${p.sector}` : ""}
          </Typography>
        )}

        <ScoreBar score={score} label={lbl} />

        {p.recommended_service && (
          <Box sx={{ mt: 1, px: "6px", py: "3px", borderRadius: "5px",
            background: L.accentBg, border: `1px solid ${L.accentBd}` }}>
            <Typography sx={{ fontSize: "0.6rem", color: L.accent, fontWeight: 600,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {p.recommended_service}
            </Typography>
          </Box>
        )}

        {p.cluster_label && (
          <Typography sx={{ fontSize: "0.6rem", color: L.text3, mt: 0.5 }}>
            Cluster: {p.cluster_label}
          </Typography>
        )}

        <Stack direction="row" spacing={0.75} sx={{ mt: 1.5 }}>
          <Button size="small" variant="outlined"
            onClick={() => navigate(`/prospects/${p.id}`)}
            sx={{ flex: 1, fontSize: "0.6rem", py: "3px", px: "6px", minWidth: 0, height: 24,
              borderColor: L.border, color: L.text1, "&:hover": { borderColor: L.borderMd } }}>
            Details
          </Button>
          <Button size="small" variant="contained"
            onClick={() => navigate(`/company/${p.company_id}/report`)}
            sx={{ flex: 1, fontSize: "0.6rem", py: "3px", px: "6px", minWidth: 0, height: 24,
              background: L.accent, "&:hover": { background: L.accentLt } }}>
            Report
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

// â”€â”€ Table skeleton â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function TableSkeleton() {
  return <>
    {Array.from({ length: 6 }).map((_, i) => (
      <TableRow key={i}>
        {Array.from({ length: 9 }).map((__, j) => (
          <TableCell key={j}>
            <Skeleton variant="text" width={j === 1 ? 130 : j === 2 ? 60 : 80} height={15}
              sx={{ bgcolor: "rgba(0,0,0,0.06)" }} />
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>;
}

// â”€â”€ Empty state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function EmptyState({ onLaunch, onHistory }: { onLaunch: () => void; onHistory: () => void }) {
  return (
    <Box sx={{ py: 10, px: 4, display: "flex", flexDirection: "column",
      alignItems: "center", textAlign: "center" }}>
      <Box sx={{ width: 60, height: 60, borderRadius: "16px", background: L.accentBg,
        border: `1px solid ${L.accentBd}`, display: "flex", alignItems: "center",
        justifyContent: "center", mb: 2.5, color: L.accent }}>
        <EmojiEventsIcon sx={{ fontSize: 26 }} />
      </Box>
      <Typography sx={{ fontSize: "1rem", fontWeight: 800, color: L.text0, mb: 0.75 }}>
        No ranked cibles yet
      </Typography>
      <Typography sx={{ fontSize: "0.78rem", color: L.text2, maxWidth: 340, mb: 3, lineHeight: 1.7 }}>
        Lancez une discovery pour g?n?rer des entreprises scor?es et construire votre classement prioritaire.
      </Typography>
      <Stack direction="row" spacing={1.5}>
        <Button variant="contained" startIcon={<RocketLaunchIcon />} onClick={onLaunch}
          sx={{ fontWeight: 700, background: L.accent, "&:hover": { background: L.accentLt } }}>
          Launch New Discovery
        </Button>
        <Button variant="outlined" startIcon={<HistoryIcon />} onClick={onHistory}
          sx={{ borderColor: L.borderMd, color: L.text1 }}>
          View History
        </Button>
      </Stack>
    </Box>
  );
}

// â”€â”€ Sort options â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SORT_OPTIONS = [
  { value: "priority",   label: "Rang de priorit?" },
  { value: "score_desc", label: "Score le plus ?lev?" },
  { value: "date_desc",  label: "Analyse r?cente" },
  { value: "name_asc",   label: "Entreprise Name Aâ†’Z" },
] as const;
type SortKey = typeof SORT_OPTIONS[number]["value"];

// â”€â”€ Main Page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function Ranging() {
  const navigate = useNavigate();
  const { prospects, loading, error, refresh } = useProspects();

  const [search,  setSearch]  = useState("");
  const [label,   setLabel]   = useState<"ALL" | "HOT" | "WARM" | "COLD">("ALL");
  const [cluster, setCluster] = useState("ALL");
  const [service, setService] = useState("ALL");
  const [sort,    setSort]    = useState<SortKey>("priority");

  // â”€â”€ Dynamic filter options â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const clusters = useMemo(() => {
    const s = new Set<string>();
    prospects.forEach((p) => { if (p.cluster_label) s.add(p.cluster_label); });
    return ["ALL", ...Array.from(s).sort()];
  }, [prospects]);

  const services = useMemo(() => {
    const s = new Set<string>();
    prospects.forEach((p) => { if (p.recommended_service) s.add(p.recommended_service); });
    return ["ALL", ...Array.from(s).sort()];
  }, [prospects]);

  // â”€â”€ KPIs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const kpis = useMemo(() => {
    const hot  = prospects.filter((p) => normalizeLabel(p.label) === "HOT").length;
    const warm = prospects.filter((p) => normalizeLabel(p.label) === "WARM").length;
    const scores = prospects.map(getScore).filter((s) => s > 0);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const best = scores.length ? Math.max(...scores) : 0;
    const signals = prospects.reduce((acc, p) => acc + (p.nb_signals_total ?? 0), 0);
    const withRang = prospects.filter((p) => p.priority_rank != null).length;
    return { total: prospects.length, hot, warm, avg, best, signals, withRang };
  }, [prospects]);

  // â”€â”€ Ranged + filtered list â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const ranked = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = prospects.filter((p) => {
      if (q) {
        const hit = p.company?.toLowerCase().includes(q) ||
          p.country?.toLowerCase().includes(q) ||
          p.sector?.toLowerCase().includes(q) ||
          p.cluster_label?.toLowerCase().includes(q) ||
          p.recommended_service?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (label   !== "ALL" && normalizeLabel(p.label) !== label) return false;
      if (cluster !== "ALL" && p.cluster_label !== cluster) return false;
      if (service !== "ALL" && p.recommended_service !== service) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === "priority") {
        const ar = a.priority_rank ?? 9999;
        const br = b.priority_rank ?? 9999;
        if (ar !== br) return ar - br;
        const sd = getScore(b) - getScore(a);
        if (sd !== 0) return sd;
        return labelWeight(normalizeLabel(b.label)) - labelWeight(normalizeLabel(a.label));
      }
      if (sort === "score_desc") return getScore(b) - getScore(a);
      if (sort === "date_desc") ?? return new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime();
      if (sort === "name_asc") ?? return (a.company ?? "").localeCompare(b.company ?? "");
      return 0;
    });

    return list;
  }, [prospects, search, label, cluster, service, sort]);

  // Top 3 always by best composite ranking (no filter applied) ?? const top3 = useMemo(() => {
    return [...prospects]
      .sort((a, b) => {
        const ar = a.priority_rank ?? 9999;
        const br = b.priority_rank ?? 9999;
        if (ar !== br) return ar - br;
        return getScore(b) - getScore(a);
      })
      .slice(0, 3);
  }, [prospects]);

  return (
    <Box className="cf-ranking-page" sx={{ pb: 6, background: L.bg, minHeight: "100vh" }}>

      {/* â”€â”€ Hero â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <Box sx={{
        borderRadius: "14px",
        background: `linear-gradient(135deg, #ffffff 0%, #f0effe 100%)`,
        border: `1px solid ${L.border}`,
        boxShadow: "0 2px 12px rgba(98,84,232,0.08)",
        p: { xs: "22px 18px", md: "28px 32px" },
        mb: 3,
        position: "relative",
        overflow: "hidden",
        "&::after": { content: '""', position: "absolute", right: -60, top: -60,
          width: 280, height: 280, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(98,84,232,0.07) 0%, transparent 70%)",
          pointerEvents: "none" },
      }}>
        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }} spacing={3}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.75 }}>
              <Box sx={{ width: 34, height: 34, borderRadius: "9px",
                background: `linear-gradient(135deg, ${L.accent}, ${L.accentLt})`,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: `0 3px 10px ${L.accent}40` }}>
                <EmojiEventsIcon sx={{ fontSize: 17, color: "#fff" }} />
              </Box>
              <Typography sx={{ fontSize: "1.45rem", fontWeight: 800, color: L.text0,
                letterSpacing: "-0.03em", lineHeight: 1 }}>
                Priority Targets Ranking
              </Typography>
            </Stack>
            <Typography sx={{ color: L.text2, fontSize: "0.78rem", mb: 2, lineHeight: 1.6, maxWidth: 520 }}>
              Identifiez les entreprises ? cibler en priorit? selon le score, le rang, le cluster et le service recommand?.
            </Typography>
            {/* Quick stats */}
            <Stack direction="row" spacing={2.5} flexWrap="wrap">
              {[
                { label: "Meilleur score",  value: loading ? ""”" : kpis.best > 0 ? `${kpis.best}` : ""”", color: L.accent },
                { label: "Cibles HOT", value: loading ? ""”" : kpis.hot,  color: L.hot  },
                { label: "WARM",        value: loading ? ""”" : kpis.warm, color: L.warm },
                { label: "Score moyen",   value: loading ? ""”" : kpis.avg > 0 ? `${kpis.avg}` : ""”", color: L.green },
              ].map((s) => (
                <Box key={s.label}>
                  <Typography sx={{ fontSize: "1.05rem", fontWeight: 800, color: s.color,
                    lineHeight: 1, letterSpacing: "-0.02em" }}>{s.value}</Typography>
                  <Typography sx={{ fontSize: "0.58rem", color: L.text3,
                    textTransform: "uppercase", letterSpacing: "0.07em" }}>{s.label}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>

          <Stack direction="row" spacing={1.5} flexShrink={0}>
            <Button variant="outlined" startIcon={<PeopleAltIcon />}
              onClick={() => navigate("/prospects")} size="small"
              sx={{ borderColor: L.borderMd, color: L.text1 }}>
              View Prospects
            </Button>
            <Button variant="contained" startIcon={<RocketLaunchIcon />}
              onClick={() => navigate("/new-discovery")} size="small"
              sx={{ fontWeight: 700, background: L.accent, boxShadow: `0 3px 10px ${L.accent}35`,
                "&:hover": { background: L.accentLt } }}>
              New Discovery
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* â”€â”€ KPI Row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <Stack direction="row" spacing={1.5} sx={{ mb: 3, flexWrap: "wrap", gap: 1.5 }}>
        <KpiCard label="Total class?"       value={loading ? ""”" : kpis.total} icon={<BusinessIcon />}          color={L.accent} />
        <KpiCard label="Cibles HOT"        value={loading ? ""”" : kpis.hot}   icon={<WhatshotIcon />}          color={L.hot}    sub="Priorit? imm?diate" />
        <KpiCard label="Opportunit?s WARM" value={loading ? ""”" : kpis.warm}  icon={<WaterDropIcon />}         color={L.warm}   />
        <KpiCard label="Meilleur score"         value={loading ? ""”" : kpis.best > 0 ? kpis.best : ""”"} icon={<EmojiEventsIcon />} color="#f59e0b" sub="Sur 100" />
        <KpiCard label="Score moyen"      value={loading ? ""”" : kpis.avg > 0 ? kpis.avg : ""”"}  icon={<TrendingUpIcon />}  color={L.green} sub="Tous prospects" />
        <KpiCard label="Signaux d?tect?s"      value={loading ? ""”" : kpis.signals > 0 ? kpis.signals.toLocaleString() : ""”"} icon={<SignalCellularAltIcon />} color={L.accent} />
      </Stack>

      {/* â”€â”€ Top 3 Podium â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {!loading && top3.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <EmojiEventsIcon sx={{ fontSize: 16, color: "#f59e0b" }} />
            <Typography sx={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em",
              textTransform: "uppercase", color: L.text3 }}>
              Top Priority Accounts
            </Typography>
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
            {top3.map((p, i) => <PodiumCard key={p.id} p={p} rank={i + 1} />)}
          </Stack>
        </Box>
      )}

      {/* â”€â”€ Error â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {error && (
        <Alert severity="error" icon={<ErrorOutlineIcon />} sx={{ mb: 2, borderRadius: "8px",
          background: "rgba(220,38,38,0.05)", border: "1px solid rgba(220,38,38,0.15)", color: "#b91c1c" }}
          action={<Button size="small" onClick={refresh} color="inherit" startIcon={<RefreshIcon />}>Retry</Button>}>
          <strong>Failed to load ranking data.</strong>{" "}
          <Typography component="span" sx={{ fontSize: "0.78rem", color: "inherit" }}>{error}</Typography>
        </Alert>
      )}

      {/* â”€â”€ Main Table Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <Card sx={{ background: L.white, border: `1px solid ${L.border}`,
        boxShadow: "0 1px 6px rgba(0,0,0,0.05)", borderRadius: "12px" }}>

        {/* Toolbar */}
        <Box sx={{ p: "12px 16px", borderBottom: `1px solid ${L.border}` }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems={{ xs: "stretch", md: "center" }}>
            <TextField size="small" placeholder="Search company, cluster, service, country"¦"
              value={search} onChange={(e) => setSearch(e.target.value)}
              InputProps={{ startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 16, color: L.text3 }} />
                </InputAdornment>
              ) }}
              sx={{ flex: 1, minWidth: 200 }} />

            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Priorit?</InputLabel>
              <Select value={label} label="Priorit?" onChange={(e) => setLabel(e.target.value as any)}>
                <MenuItem value="ALL">Tous les labels</MenuItem>
                <MenuItem value="HOT">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <WhatshotIcon sx={{ fontSize: 14, color: L.hot }} /><span>HOT</span>
                  </Stack>
                </MenuItem>
                <MenuItem value="WARM">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <WaterDropIcon sx={{ fontSize: 14, color: L.warm }} /><span>WARM</span>
                  </Stack>
                </MenuItem>
                <MenuItem value="COLD">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AcUnitIcon sx={{ fontSize: 14, color: L.cold }} /><span>COLD</span>
                  </Stack>
                </MenuItem>
              </Select>
            </FormControl>

            {clusters.length > 2 && (
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Cluster</InputLabel>
                <Select value={cluster} label="Cluster" onChange={(e) => setCluster(e.target.value)}>
                  {clusters.map((c) => <MenuItem key={c} value={c}>{c === "ALL" ? "Tous les clusters" : c}</MenuItem>)}
                </Select>
              </FormControl>
            )}

            {services.length > 2 && (
              <FormControl size="small" sx={{ minWidth: 170 }}>
                <InputLabel>Service</InputLabel>
                <Select value={service} label="Service" onChange={(e) => setService(e.target.value)}>
                  {services.map((s) => <MenuItem key={s} value={s}>{s === "ALL" ? "Tous les services" : s}</MenuItem>)}
                </Select>
              </FormControl>
            )}

            <FormControl size="small" sx={{ minWidth: 155 }}>
              <InputLabel>Trier par</InputLabel>
              <Select value={sort} label="Trier par" onChange={(e) => setSort(e.target.value as SortKey)}>
                {SORT_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
              </Select>
            </FormControl>

            <Stack direction="row" alignItems="center" spacing={1} flexShrink={0}>
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={refresh} disabled={loading}>
                  <RefreshIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              {!loading && (
                <Chip size="small" label={`${ranked.length} cible${ranked.length !== 1 ? "s" : ""}`}
                  sx={{ height: 22, fontSize: "0.62rem", fontWeight: 700,
                    background: L.accentBg, color: L.accent, border: `1px solid ${L.accentBd}` }} />
              )}
            </Stack>
          </Stack>
        </Box>

        {loading && <LinearProgress sx={{ height: 2,
          "& .MuiLinearProgress-bar": { background: L.accent },
          background: "rgba(98,84,232,0.08)" }} />}

        {/* Table */}
        <Box sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 1000 }}>
            <TableHead>
              <TableRow sx={{ "& th": { background: "#fafafa", color: L.text3,
                fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.07em",
                textTransform: "uppercase", borderBottom: `1px solid ${L.border}` } }}>
                <TableCell sx={{ pl: "20px", width: 48 }}>Rang</TableCell>
                <TableCell>Entreprise</TableCell>
                <TableCell>Score</TableCell>
                <TableCell>Priorit?</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Cluster</TableCell>
                <TableCell>Service</TableCell>
                <TableCell align="center">Signaux</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right" sx={{ pr: "20px" }}>Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading && <TableSkeleton />}

              {!loading && ranked.map((p, idx) => {
                const score = getScore(p);
                const lbl = p.label ?? p.stage ?? "COLD";
                return (
                  <TableRow key={p.id} hover ?? sx={{ cursor: "pointer",
                      "&:hover .act-btns": { opacity: 1 },
                      "&:hover": { background: "rgba(98,84,232,0.02)" },
                      "&:last-child td": { border: 0 },
                    }}
                    onClick={() => navigate(`/prospects/${p.id}`)}>

                    {/* Rang */}
                    <TableCell sx={{ pl: "20px" }}>
                      <Box sx={{ width: 26, height: 26, borderRadius: "7px",
                        background: idx < 3 ? `linear-gradient(135deg, ${L.accent}, ${L.accentLt})` : "rgba(0,0,0,0.04)",
                        display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Typography sx={{ fontSize: "0.7rem", fontWeight: 800,
                          color: idx < 3 ? "#fff" : L.text3 }}>
                          {idx + 1}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Entreprise */}
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Box sx={{ width: 30, height: 30, borderRadius: "8px", flexShrink: 0,
                          background: L.accentBg, border: `1px solid ${L.accentBd}`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: L.accent, fontSize: "0.72rem", fontWeight: 800 }}>
                          {(p.company ?? "?")[0]?.toUpperCase()}
                        </Box>
                        <Box>
                          <Typography sx={{ fontSize: "0.8rem", fontWeight: 800, color: L.text0, lineHeight: 1.3 }}>
                            {p.company || ""”"}
                          </Typography>
                          {(p.country || p.sector) && (
                            <Typography sx={{ fontSize: "0.63rem", color: L.text3, lineHeight: 1.3 }}>
                              {[p.country, p.sector].filter(Boolean).join(" . ")}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    </TableCell>

                    {/* Score */}
                    <TableCell><ScoreBar score={score} label={lbl} /></TableCell>

                    {/* Label */}
                    <TableCell><LabelBadge label={lbl} /></TableCell>

                    {/* Action recommendation */}
                    <TableCell><ActionRec label={lbl} /></TableCell>

                    {/* Cluster */}
                    <TableCell>
                      {p.cluster_label
                        ? <Chip size="small" label={p.cluster_label}
                            sx={{ height: 19, fontSize: "0.6rem", fontWeight: 600,
                              background: "rgba(0,0,0,0.04)", color: L.text1, border: `1px solid ${L.border}`,
                              maxWidth: 120, "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }} />
                        : <Typography sx={{ fontSize: "0.72rem", color: L.text3 }}>"”</Typography>
                      }
                    </TableCell>

                    {/* Service */}
                    <TableCell>
                      {p.recommended_service
                        ? <Chip size="small" label={p.recommended_service}
                            sx={{ height: 19, fontSize: "0.6rem", fontWeight: 600,
                              background: L.accentBg, color: L.accent, border: `1px solid ${L.accentBd}`,
                              maxWidth: 140, "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }} />
                        : <Typography sx={{ fontSize: "0.72rem", color: L.text3 }}>"”</Typography>
                      }
                    </TableCell>

                    {/* Signaux */}
                    <TableCell align="center">
                      {p.nb_signals_total != null
                        ? <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.4}>
                            <SignalCellularAltIcon sx={{ fontSize: 12, color: L.text3 }} />
                            <Typography sx={{ fontSize: "0.78rem", fontWeight: 700, color: L.text1 }}>
                              {p.nb_signals_total}
                            </Typography>
                          </Stack>
                        : <Typography sx={{ fontSize: "0.72rem", color: L.text3 }}>"”</Typography>
                      }
                    </TableCell>

                    {/* Date */}
                    <TableCell>
                      <Typography sx={{ fontSize: "0.7rem", color: L.text3 }}>{fmt(p)}</Typography>
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="right" sx={{ pr: "16px" }}>
                      <Stack direction="row" spacing={0.75} justifyContent="flex-end"
                        className="act-btns"
                        sx={{ opacity: 0.35, transition: "opacity 0.15s" }}
                        onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="View Details">
                          <Button size="small" variant="outlined"
                            onClick={() => navigate(`/prospects/${p.id}`)}
                            endIcon={<ArrowForwardIcon sx={{ fontSize: "11px !important" }} />}
                            sx={{ minWidth: 0, px: "8px", height: 26, fontSize: "0.62rem",
                              borderColor: L.borderMd, color: L.text1 }}>
                            Details
                          </Button>
                        </Tooltip>
                        <Tooltip title="Open Entreprise Report">
                          <Button size="small" variant="contained"
                            onClick={() => navigate(`/company/${p.company_id}/report`)}
                            endIcon={<OpenInNewIcon sx={{ fontSize: "10px !important" }} />}
                            sx={{ minWidth: 0, px: "8px", height: 26, fontSize: "0.62rem",
                              background: L.accent, "&:hover": { background: L.accentLt } }}>
                            Report
                          </Button>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}

              {/* Empty */}
              {!loading && ranked.length === 0 && !error && (
                <TableRow>
                  <TableCell colSpan={10} sx={{ border: "none", p: 0 }}>
                    <EmptyState ?? onLaunch={() => navigate("/new-discovery")}
                      onHistory={() => navigate("/history")}
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* Footer */}
        {!loading && ranked.length > 0 && (
          <Box sx={{ px: "20px", py: "10px", borderTop: `1px solid ${L.border}`,
            display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography sx={{ fontSize: "0.68rem", color: L.text3 }}>
              Showing <strong style={{ color: L.text1 }}>{ranked.length}</strong> of{" "}
              <strong style={{ color: L.text1 }}>{kpis.total}</strong> ranked cibles
            </Typography>
            <Button size="small" variant="text" startIcon={<HistoryIcon />}
              onClick={() => navigate("/history")}
              sx={{ fontSize: "0.68rem", color: L.text2 }}>
              View History
            </Button>
          </Box>
        )}
      </Card>
    </Box>
  );
}

