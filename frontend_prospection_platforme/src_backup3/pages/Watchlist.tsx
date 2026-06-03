/**
 * Watchlist.tsx — Page Watchlist premium pour Confoline
 * Prospects réels via prospectsService.list() + métadonnées localStorage via watchlistService.
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
  FormControl,
  InputLabel,
  Alert,
  Skeleton,
} from "@mui/material";
import {
  BookmarkAdd as BookmarkAddIcon,
  BookmarkRemove as BookmarkRemoveIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Search as SearchIcon,
  OpenInNew as OpenInNewIcon,
  PersonSearch as PersonSearchIcon,
  AutoAwesome as AutoAwesomeIcon,
  TrendingUp as TrendingUpIcon,
  Bolt as BoltIcon,
  EditNote as EditNoteIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
  Radar as RadarIcon,
  Flag as FlagIcon,
  Visibility as VisibilityIcon,
  WorkspacePremium as WorkspacePremiumIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

import { prospectsService } from "../services/prospects.service";
import { watchlistService } from "../services/watchlist.service";
import type { Prospect } from "../types/Prospect";
import type { WatchlistEntry, WatchlistStatus } from "../types/Watchlist";

// ─── Design tokens ────────────────────────────────────────────────────────────
const PURPLE = "#6254E8";
const PURPLE_LIGHT = "#EEF2FF";
const PURPLE_MID = "#7C6FF5";

// ─── Label helpers ────────────────────────────────────────────────────────────
function LabelChip({ label }: { label?: string }) {
  if (label === "HOT") return (
      <Chip
      size="small"
        label="HOT"
        sx={{
          background: "linear-gradient(135deg,#FFF7ED,#FFEDD5)",
          color: "#C2410C",
          fontWeight: 800,
          fontSize: 11,
          border: "1px solid #FED7AA",
        }}
      />
    );
  if (label === "WARM") return (
      <Chip
      size="small"
        label="WARM"
        sx={{
          background: "linear-gradient(135deg,#F0FDF4,#DCFCE7)",
          color: "#16A34A",
          fontWeight: 800,
          fontSize: 11,
          border: "1px solid #BBF7D0",
        }}
      />
    );
  return (
    <Chip
      size="small"
      label={label || "COLD"}
      sx={{
        background: "#F3F4F6",
        color: "#6B7280",
        fontWeight: 800,
        fontSize: 11,
        border: "1px solid #E5E7EB",
      }}
    />
  );
}

function StatusChip({ status }: { status: WatchlistStatus }) {
  const map: Record<WatchlistStatus, { label: string; bg: string; color: string; icon: React.ReactNode }> = {
    priority: { label: "Priority", bg: "#FEF3C7", color: "#B45309", icon: <FlagIcon sx={{ fontSize: 11 }} /> },
    strategic: { label: "Strategic", bg: "#EEF2FF", color: PURPLE, icon: <WorkspacePremiumIcon sx={{ fontSize: 11 }} /> },
    review_later: { label: "Review Later", bg: "#F3F4F6", color: "#6B7280", icon: <VisibilityIcon sx={{ fontSize: 11 }} /> },
    warm_to_hot: { label: "WARM → HOT", bg: "#ECFDF5", color: "#059669", icon: <TrendingUpIcon sx={{ fontSize: 11 }} /> },
  };
  const cfg = map[status]  map.review_later;
  return (
    <Chip
      size="small"
      icon={<Box sx={{ color: cfg.color, display: "flex", ml: 0.5 }}>{cfg.icon}</Box>}
      label={cfg.label}
      sx={{
        background: cfg.bg,
        color: cfg.color,
        fontWeight: 700,
        fontSize: 11,
        border: `1px solid ${cfg.color}22`,
        "& .MuiChip-icon": { color: "inherit" },
      }}
    />
  );
}

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 75 ? "#16A34A" : score >= 45 ? "#D97706" : "#DC2626";
  return (
    <Box
      sx={{
        width: 44,
        height: 44,
        borderRadius: "12px",
        background: `${color}18`,
        border: `1.5px solid ${color}44`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Typography sx={{ fontSize: 14, fontWeight: 900, color }}>{Math.round(score)}</Typography>
    </Box>
  );
}

// ─── KPI Card ────────────────────────────────────────────────────────────────
function KpiCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent?: string;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 140,
        borderRadius: "16px",
        border: "1px solid #F0F0F0",
        background: "#FFFFFF",
        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
        transition: "box-shadow 0.2s",
        "&:hover": { boxShadow: "0 4px 16px rgba(98,84,232,0.10)" },
      }}
    >
      <CardContent sx={{ p: "18px !important" }}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
          <Box>
            <Typography sx={{ fontSize: 12, color: "#9CA3AF", fontWeight: 600, mb: 0.5 }}>{label}</Typography>
            <Typography sx={{ fontSize: 26, fontWeight: 900, color: accent ?? "#111827", lineHeight: 1 }}>
              {value}
            </Typography>
            {sub && <Typography sx={{ fontSize: 11, color: "#9CA3AF", mt: 0.5 }}>{sub}</Typography>}
          </Box>
          <Box
      sx={{
              width: 40,
              height: 40,
              borderRadius: "12px",
              background: accent ? `${accent}18` : PURPLE_LIGHT,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: accent ?? PURPLE,
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ─── Note Dialog ──────────────────────────────────────────────────────────────
function NoteDialog({
  open,
  initialNote,
  companyName,
  onClose,
  onSave,
}: {
  open: boolean;
  initialNote: string;
  companyName: string;
  onClose: () => void;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState(initialNote);
  useEffect(() => setNote(initialNote), [initialNote]);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: "16px" } }}>
      <DialogTitle sx={{ pb: 1, fontWeight: 800, fontSize: 17 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <span>Note — {companyName}</span>
          <IconButton size="small" onClick={onClose}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <TextField
      autoFocus ?? multiline ?? rows={4}
          fullWidth ?? placeholder="Add a personal note about this company…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          sx={{ mt: 1, "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} sx={{ color: "#6B7280" }}>Cancel</Button>
        <Button
      variant="contained"
          onClick={() => { onSave(note); onClose(); }}
          sx={{ borderRadius: "10px", background: `linear-gradient(135deg,${PURPLE},${PURPLE_MID})`, fontWeight: 700 }}
        >
          Save Note
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function WatchlistSkeleton() {
  return (
    <Stack spacing={2}>
      {[1, 2, 3].map((i) => (
        <Card key={i} elevation={0} sx={{ borderRadius: "14px", border: "1px solid #F0F0F0" }}>
          <CardContent sx={{ p: "20px !important" }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Skeleton variant="rounded" width={44} height={44} sx={{ borderRadius: "12px" }} />
              <Box flex={1}>
                <Skeleton width="40%" height={20} />
                <Skeleton width="60%" height={16} sx={{ mt: 0.5 }} />
              </Box>
              <Skeleton width={80} height={32} sx={{ borderRadius: "8px" }} />
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ navigate }: { navigate: (to: string) => void }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "20px",
        border: "2px dashed #E5E7EB",
        background: "linear-gradient(135deg,#FAFAFA,#F8F7FF)",
        py: 8,
        px: 4,
        textAlign: "center",
      }}
    >
      <Box
      sx={{
          width: 72,
          height: 72,
          borderRadius: "20px",
          background: `linear-gradient(135deg,${PURPLE_LIGHT},#E0E7FF)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mx: "auto",
          mb: 3,
        }}
      >
        <RadarIcon sx={{ fontSize: 36, color: PURPLE }} />
      </Box>
      <Typography sx={{ fontSize: 22, fontWeight: 900, color: "#111827", mb: 1 }}>
        Your watchlist is empty
      </Typography>
      <Typography sx={{ fontSize: 14, color: "#6B7280", maxWidth: 440, mx: "auto", mb: 4, lineHeight: 1.7 }}>
        Add promising companies from Prospects or Ranking to monitor them later,
        track warm opportunities, and plan future commercial actions.
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="center">
        <Button
      variant="contained"
          startIcon={<PersonSearchIcon />}
          onClick={() => navigate("/prospects")}
          sx={{
            borderRadius: "12px",
            fontWeight: 700,
            background: `linear-gradient(135deg,${PURPLE},${PURPLE_MID})`,
            px: 3,
          }}
        >
          Browse Prospects
        </Button>
        <Button
      variant="outlined"
          startIcon={<AutoAwesomeIcon />}
          onClick={() => navigate("/new-discovery")}
          sx={{ borderRadius: "12px", fontWeight: 700, borderColor: PURPLE, color: PURPLE, px: 3 }}
        >
          Launch New Discovery
        </Button>
      </Stack>
    </Card>
  );
}

// ─── Suggested candidate card ─────────────────────────────────────────────────
function SuggestedCard({
  prospect,
  reason,
  onAdd,
}: {
  prospect: Prospect;
  reason: string;
  onAdd: () => void;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "14px",
        border: "1px solid #F0F0F0",
        background: "#FAFAFA",
        transition: "box-shadow 0.2s,border-color 0.2s",
        "&:hover": { boxShadow: "0 4px 16px rgba(98,84,232,0.10)", borderColor: `${PURPLE}44` },
      }}
    >
      <CardContent sx={{ p: "16px !important" }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <ScoreBadge score={prospect.final_score ?? prospect.score ?? 0} />
          <Box flex={1} minWidth={0}>
            <Typography sx={{ fontSize: 14, fontWeight: 800, color: "#111827" }} noWrap>
              {prospect.company}
            </Typography>
            <Typography sx={{ fontSize: 12, color: "#9CA3AF" }} noWrap>
              {reason}
            </Typography>
          </Box>
          <LabelChip label={prospect.label} />
          <Button
      size="small"
            variant="outlined"
            startIcon={<BookmarkAddIcon sx={{ fontSize: 14 }} />}
            onClick={onAdd}
            sx={{
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: 12,
              borderColor: PURPLE,
              color: PURPLE,
              whiteSpace: "nowrap",
              "&:hover": { background: PURPLE_LIGHT },
            }}
          >
            Watch
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ─── Main Watchlist Card Row ───────────────────────────────────────────────────
function WatchlistCard({
  prospect,
  entry,
  onRemove,
  onTogglePriority,
  onEditNote,
  onStatusChange,
  navigate,
}: {
  prospect: Prospect;
  entry: WatchlistEntry;
  onRemove: () => void;
  onTogglePriority: () => void;
  onEditNote: () => void;
  onStatusChange: (s: WatchlistStatus) => void;
  navigate: (to: string) => void;
}) {
  const score = prospect.final_score ?? prospect.score ?? 0;
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "14px",
        border: entry.priority ? `1.5px solid ${PURPLE}55` : "1px solid #F0F0F0",
        background: entry.priority
          ? "linear-gradient(135deg,#FAFAFE,#F5F3FF)"
          : "#FFFFFF",
        transition: "box-shadow 0.2s,border-color 0.2s",
        "&:hover": { boxShadow: "0 4px 20px rgba(98,84,232,0.10)" },
      }}
    >
      <CardContent sx={{ p: "18px !important" }}>
        <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} spacing={2}>
          {/* Score + priority star */}
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Tooltip title={entry.priority ? "Remove priority" : "Mark as priority"}>
              <IconButton size="small" onClick={onTogglePriority} sx={{ p: 0.3 }}>
                {entry.priority ? (
                  <StarIcon sx={{ fontSize: 18, color: "#FBBF24" }} />
                ) : (
                  <StarBorderIcon sx={{ fontSize: 18, color: "#D1D5DB" }} />
                )}
              </IconButton>
            </Tooltip>
            <ScoreBadge score={score} />
          </Stack>

          {/* Company info */}
          <Box flex={1} minWidth={0}>
            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
              <Typography sx={{ fontSize: 15, fontWeight: 800, color: "#111827" }}>
                {prospect.company}
              </Typography>
              <LabelChip label={prospect.label} />
              <StatusChip status={entry.status} />
            </Stack>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" sx={{ mt: 0.5 }}>
              {prospect.sector && (
                <Typography sx={{ fontSize: 12, color: "#9CA3AF" }}>{prospect.sector}</Typography>
              )}
              {prospect.country && (
                <Typography sx={{ fontSize: 12, color: "#9CA3AF" }}>· {prospect.country}</Typography>
              )}
              {prospect.recommended_service && (
                <Typography sx={{ fontSize: 12, color: "#6B7280" }}>
                  · {prospect.recommended_service}
                </Typography>
              )}
              {prospect.nb_signals_total != null && (
                <Typography sx={{ fontSize: 12, color: "#9CA3AF" }}>
                  · {prospect.nb_signals_total} signals
                </Typography>
              )}
            </Stack>
            {entry.note && (
              <Typography
      sx={{
                  fontSize: 12,
                  color: "#6B7280",
                  mt: 0.8,
                  fontStyle: "italic",
                  background: "#F9FAFB",
                  borderRadius: "8px",
                  px: 1.5,
                  py: 0.6,
                  border: "1px solid #F0F0F0",
                  display: "inline-block",
                  maxWidth: "100%",
                }}
                noWrap
              >
                "{entry.note}"
              </Typography>
            )}
          </Box>

          {/* Status selector */}
          <FormControl size="small" sx={{ minWidth: 148 }}>
            <Select
      value={entry.status}
              onChange={(e) => onStatusChange(e.target.value as WatchlistStatus)}
              sx={{
                fontSize: 12,
                borderRadius: "10px",
                ".MuiOutlinedInput-notchedOutline": { borderColor: "#E5E7EB" },
              }}
            >
              <MenuItem value="priority">⚑ Priority</MenuItem>
              <MenuItem value="strategic">◈ Strategic</MenuItem>
              <MenuItem value="review_later">○ Review Later</MenuItem>
              <MenuItem value="warm_to_hot">↑ WARM → HOT</MenuItem>
            </Select>
          </FormControl>

          {/* Actions */}
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Tooltip title="Edit note">
              <IconButton size="small" onClick={onEditNote} sx={{ color: "#9CA3AF", "&:hover": { color: PURPLE } }}>
                <EditNoteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="View details">
              <IconButton
      size="small"
                onClick={() => navigate(`/prospects/${prospect.id}`)}
                sx={{ color: "#9CA3AF", "&:hover": { color: PURPLE } }}
              >
                <PersonSearchIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            {prospect.company_id && (
              <Tooltip title="Open report">
                <IconButton
      size="small"
                  onClick={() => navigate(`/company/${prospect.company_id}/report`)}
                  sx={{ color: "#9CA3AF", "&:hover": { color: PURPLE } }}
                >
                  <OpenInNewIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title="Remove from watchlist">
              <IconButton
      size="small"
                onClick={onRemove}
                sx={{ color: "#9CA3AF", "&:hover": { color: "#EF4444" } }}
              >
                <BookmarkRemoveIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Watchlist() {
  const navigate = useNavigate();

  // ── State ──
  const [allProspects, setAllProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);

  const [search, setSearch] = useState("");
  const [filterLabel, setFilterLabel] = useState<"ALL" | "HOT" | "WARM" | "COLD">("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | WatchlistStatus>("ALL");
  const [sortBy, setSortBy] = useState<"priority" | "score" | "latest_analysis" | "recently_added" | "name">("priority");

  const [noteDialog, setNoteDialog] = useState<{ open: boolean; company_id: string; company: string; note: string }>({
    open: false, company_id: "", company: "", note: "",
  });

  // ── Load ──
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await prospectsService.list();
      setAllProspects(data);
      setEntries(watchlistService.getWatchlist());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load prospects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Watchlist entries enriched with prospect data ──
  const watchlistMap = useMemo(() => {
    const map = new Map<string, WatchlistEntry>();
    entries.forEach((e) => map.set(e.company_id, e));
    return map;
  }, [entries]);

  const watchlistedProspects = useMemo<Array<{ prospect: Prospect; entry: WatchlistEntry }>>(() => {
    return allProspects
      .filter((p) => watchlistMap.has(p.company_id))
      .map((p) => ({ prospect: p, entry: watchlistMap.get(p.company_id)! }));
  }, [allProspects, watchlistMap]);

  // ── KPIs ──
  const kpis = useMemo(() => {
    const total = watchlistedProspects.length;
    const priority = watchlistedProspects.filter((w) => w.entry.priority).length;
    const warm = watchlistedProspects.filter((w) => w.prospect.label === "WARM").length;
    const withNotes = watchlistedProspects.filter((w) => w.entry.note.trim().length > 0).length;
    const avgScore =
      total > 0
        ? Math.round(
            watchlistedProspects.reduce((sum, w) => sum + (w.prospect.final_score ?? w.prospect.score ?? 0), 0) / total
          )
        : 0;
    return { total, priority, warm, withNotes, avgScore };
  }, [watchlistedProspects]);

  // ── Filtering & sorting ──
  const filtered = useMemo(() => {
    let list = [...watchlistedProspects];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        ({ prospect: p }) =>
          p.company.toLowerCase().includes(q) ||
          (p.sector ?? "").toLowerCase().includes(q) ||
          (p.country ?? "").toLowerCase().includes(q)
      );
    }
    if (filterLabel !== "ALL") {
      list = list.filter(({ prospect: p }) => p.label === filterLabel);
    }
    if (filterStatus !== "ALL") {
      list = list.filter(({ entry }) => entry.status === filterStatus);
    }

    list.sort((a, b) => {
      if (sortBy === "priority") {
        if (a.entry.priority !== b.entry.priority) return a.entry.priority ? -1 : 1;
        return (b.prospect.final_score ?? 0) - (a.prospect.final_score ?? 0);
      }
      if (sortBy === "score") return (b.prospect.final_score ?? 0) - (a.prospect.final_score ?? 0);
      if (sortBy === "latest_analysis") return (b.prospect.updatedAt ?? "").localeCompare(a.prospect.updatedAt ?? "");
      if (sortBy === "recently_added") return b.entry.added_at.localeCompare(a.entry.added_at);
      if (sortBy === "name") return a.prospect.company.localeCompare(b.prospect.company);
      return 0;
    });

    return list;
  }, [watchlistedProspects, search, filterLabel, filterStatus, sortBy]);

  // ── Suggested candidates ──
  const suggestions = useMemo(() => {
    const watchlistedIds = new Set(entries.map((e) => e.company_id));
    return allProspects
      .filter((p) => !watchlistedIds.has(p.company_id))
      .filter((p) => {
        const score = p.final_score ?? p.score ?? 0;
        return (
          (p.label === "WARM" && score >= 50) ||
          p.label === "HOT" ||
          (p.nb_signals_total ?? 0) >= 5 ||
          (p.cluster_label ?? "").toLowerCase().includes("strategic")
        );
      })
      .sort((a, b) => (b.final_score ?? b.score ?? 0) - (a.final_score ?? a.score ?? 0))
      .slice(0, 6)
      .map((p) => {
        const score = p.final_score ?? p.score ?? 0;
        let reason = "Recommended prospect";
        if (p.label === "HOT") reason = "HOT account — high commercial priority";
        else if (p.label === "WARM" && score >= 70) reason = "WARM account close to HOT";
        else if ((p.nb_signals_total ?? 0) >= 5) reason = `High signal volume (${p.nb_signals_total} signals)`;
        else if ((p.cluster_label ?? "").toLowerCase().includes("strategic")) reason = "Strategic cluster";
        else if (p.recommended_service) reason = `Recommended service: ${p.recommended_service}`;
        return { prospect: p, reason };
      });
  }, [allProspects, entries]);

  // ── Handlers ──
  const handleAdd = useCallback((company_id: string, opts?: { status?: "warm_to_hot" }) => {
    watchlistService.addToWatchlist(company_id, opts);
    setEntries(watchlistService.getWatchlist());
  }, []);

  const handleRemove = useCallback((company_id: string) => {
    watchlistService.removeFromWatchlist(company_id);
    setEntries(watchlistService.getWatchlist());
  }, []);

  const handleTogglePriority = useCallback((company_id: string) => {
    watchlistService.togglePriority(company_id);
    setEntries(watchlistService.getWatchlist());
  }, []);

  const handleStatusChange = useCallback((company_id: string, status: WatchlistStatus) => {
    watchlistService.updateStatus(company_id, status);
    setEntries(watchlistService.getWatchlist());
  }, []);

  const handleSaveNote = useCallback((company_id: string, note: string) => {
    watchlistService.updateNote(company_id, note);
    setEntries(watchlistService.getWatchlist());
  }, []);

  const openNoteDialog = useCallback((company_id: string, company: string, note: string) => {
    setNoteDialog({ open: true, company_id, company, note });
  }, []);

  // ── Render ──
  return (
    <Box className="cf-watchlist-page" sx={{ maxWidth: 1200, mx: "auto" }}>
      {/* ── Hero ── */}
      <Box
      sx={{
          borderRadius: "20px",
          background: "linear-gradient(135deg,#F8F7FF 0%,#EEF2FF 50%,#F0FDF4 100%)",
          border: "1px solid #E8E4FF",
          px: { xs: 3, md: 5 },
          py: 4,
          mb: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <Box
      sx={{
            position: "absolute",
            top: -30,
            right: -30,
            width: 200,
            height: 200,
            borderRadius: "50%",
            background: `radial-gradient(circle,${PURPLE}18,transparent 70%)`,
            pointerEvents: "none",
          }}
        />
        <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} justifyContent="space-between" spacing={3}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
              <Box
      sx={{
                  width: 40,
                  height: 40,
                  borderRadius: "12px",
                  background: `linear-gradient(135deg,${PURPLE},${PURPLE_MID})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <RadarIcon sx={{ color: "#fff", fontSize: 22 }} />
              </Box>
              <Typography sx={{ fontSize: 26, fontWeight: 900, color: "#111827" }}>
                Strategic Watchlist
              </Typography>
            </Stack>
            <Typography sx={{ fontSize: 14, color: "#6B7280", maxWidth: 520, lineHeight: 1.7 }}>
              Track warm opportunities, strategic accounts, and companies that deserve ?? a future commercial action.
            </Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <Button
      variant="outlined"
              startIcon={<PersonSearchIcon />}
              onClick={() => navigate("/prospects")}
              sx={{ borderRadius: "12px", fontWeight: 700, borderColor: PURPLE, color: PURPLE, "&:hover": { background: PURPLE_LIGHT } }}
            >
              Add from Prospects
            </Button>
            <Button
      variant="contained"
              startIcon={<AutoAwesomeIcon />}
              onClick={() => navigate("/new-discovery")}
              sx={{
                borderRadius: "12px",
                fontWeight: 700,
                background: `linear-gradient(135deg,${PURPLE},${PURPLE_MID})`,
                boxShadow: `0 4px 14px ${PURPLE}44`,
              }}
            >
              Launch New Discovery
            </Button>
          </Stack>
        </Stack>

        {/* KPI summary strip */}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 3 }} flexWrap="wrap">
          <KpiCard
      label="Total Watchlisted"
            value={kpis.total}
            sub="companies monitored"
            icon={<RadarIcon sx={{ fontSize: 20 }} />}
            accent={PURPLE}
          />
          <KpiCard
      label="Priority Accounts"
            value={kpis.priority}
            sub="marked as priority"
            icon={<StarIcon sx={{ fontSize: 20 }} />}
            accent="#FBBF24"
          />
          <KpiCard
      label="WARM Prospects"
            value={kpis.warm}
            sub="WARM → HOT potential"
            icon={<TrendingUpIcon sx={{ fontSize: 20 }} />}
            accent="#16A34A"
          />
          <KpiCard
      label="Notes Added"
            value={kpis.withNotes}
            sub="with personal notes"
            icon={<EditNoteIcon sx={{ fontSize: 20 }} />}
            accent="#6B7280"
          />
          {kpis.total > 0 && (
            <KpiCard
      label="Average Score"
              value={kpis.avgScore}
              sub="across watchlist"
              icon={<BoltIcon sx={{ fontSize: 20 }} />}
              accent="#7C6FF5"
            />
          )}
        </Stack>
      </Box>

      {/* ── Error ── */}
      {error && (
        <Alert
      severity="error"
          action={
            <Button size="small" startIcon={<RefreshIcon />} onClick={load} sx={{ fontWeight: 700 }}>
              Retry
            </Button>
          }
          sx={{ borderRadius: "12px", mb: 3 }}
        >
          {error}
        </Alert>
      )}

      {/* ── Loading ── */}
      {loading && (
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.5} mb={3}>
            <CircularProgress size={18} sx={{ color: PURPLE }} />
            <Typography sx={{ fontSize: 14, color: "#9CA3AF" }}>Loading watchlist…</Typography>
          </Stack>
          <WatchlistSkeleton />
        </Box>
      )}

      {!loading && !error && (
        <>
          {/* ── Watchlist content ── */}
          {entries.length === 0 ? (
            <EmptyState navigate={navigate} />
          ) : (
            <>
              {/* Toolbar */}
              <Card
      elevation={0}
                sx={{
                  borderRadius: "14px",
                  border: "1px solid #F0F0F0",
                  mb: 2.5,
                  px: 2.5,
                  py: 2,
                }}
              >
                <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
                  <TextField
      size="small"
                    placeholder="Search companies…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ fontSize: 18, color: "#9CA3AF" }} />
                        </InputAdornment>
                      ),
                    }}
                    sx={{ flex: 1, "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
                  />
                  <FormControl size="small" sx={{ minWidth: 130 }}>
                    <InputLabel>Label</InputLabel>
                    <Select
      value={filterLabel}
                      label="Label"
                      onChange={(e) => setFilterLabel(e.target.value as typeof filterLabel)}
                      sx={{ borderRadius: "10px" }}
                    >
                      <MenuItem value="ALL">All labels</MenuItem>
                      <MenuItem value="HOT">HOT</MenuItem>
                      <MenuItem value="WARM">WARM</MenuItem>
                      <MenuItem value="COLD">COLD</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ minWidth: 148 }}>
                    <InputLabel>Status</InputLabel>
                    <Select
      value={filterStatus}
                      label="Status"
                      onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                      sx={{ borderRadius: "10px" }}
                    >
                      <MenuItem value="ALL">All statuses</MenuItem>
                      <MenuItem value="priority">Priority</MenuItem>
                      <MenuItem value="strategic">Strategic</MenuItem>
                      <MenuItem value="review_later">Review Later</MenuItem>
                      <MenuItem value="warm_to_hot">WARM → HOT</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>Sort by</InputLabel>
                    <Select
      value={sortBy}
                      label="Sort by"
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      sx={{ borderRadius: "10px" }}
                    >
                      <MenuItem value="priority">Priority first</MenuItem>
                      <MenuItem value="score">Highest score</MenuItem>
                      <MenuItem value="latest_analysis">Latest analysis</MenuItem>
                      <MenuItem value="recently_added">Recently added</MenuItem>
                      <MenuItem value="name">Company name</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>
              </Card>

              {/* Results count */}
              <Typography sx={{ fontSize: 13, color: "#9CA3AF", mb: 1.5, px: 0.5 }}>
                {filtered.length} compan{filtered.length !== 1 ? "ies" : "y"} in watchlist
                {filtered.length !== watchlistedProspects.length && ` (${watchlistedProspects.length} total)`}
              </Typography>

              {/* Watchlist cards */}
              {filtered.length === 0 ? (
                <Card elevation={0} sx={{ borderRadius: "14px", border: "1px solid #F0F0F0", py: 5, textAlign: "center" }}>
                  <Typography sx={{ fontSize: 15, color: "#6B7280" }}>
                    No companies match the current filters.
                  </Typography>
                </Card>
              ) : (
                <Stack spacing={1.5}>
                  {filtered.map(({ prospect, entry }) => (
                    <WatchlistCard
      key={prospect.company_id}
                      prospect={prospect}
                      entry={entry}
                      navigate={navigate}
                      onRemove={() => handleRemove(prospect.company_id)}
                      onTogglePriority={() => handleTogglePriority(prospect.company_id)}
                      onEditNote={() =>
                        openNoteDialog(prospect.company_id, prospect.company, entry.note)
                      }
                      onStatusChange={(s) => handleStatusChange(prospect.company_id, s)}
                    />
                  ))}
                </Stack>
              )}
            </>
          )}

          {/* ── Suggested to Watch ── */}
          {suggestions.length > 0 && (
            <Box sx={{ mt: 5 }}>
              <Divider sx={{ mb: 3 }} />
              <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
                <Box
      sx={{
                    width: 32,
                    height: 32,
                    borderRadius: "10px",
                    background: `linear-gradient(135deg,${PURPLE_LIGHT},#E0E7FF)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <BoltIcon sx={{ fontSize: 18, color: PURPLE }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: "#111827" }}>
                    Suggested to Watch
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: "#9CA3AF" }}>
                    High-potential prospects not yet in your watchlist
                  </Typography>
                </Box>
              </Stack>
              <Stack spacing={1.5}>
                {suggestions.map(({ prospect, reason }) => (
                  <SuggestedCard
      key={prospect.company_id}
                    prospect={prospect}
                    reason={reason}
                    onAdd={() => {
                      const status: WatchlistStatus =
                        prospect.label === "HOT" ? "priority" :
                        prospect.label === "WARM" ? "warm_to_hot" :
                        "review_later";
                      handleAdd(prospect.company_id, { status: status as any });
                    }}
                  />
                ))}
              </Stack>
            </Box>
          )}
        </>
      )}

      {/* ── Note Dialog ── */}
      <NoteDialog
      open={noteDialog.open}
        initialNote={noteDialog.note}
        companyName={noteDialog.company}
        onClose={() => setNoteDialog((d) => ({ ...d, open: false }))}
        onSave={(note) => handleSaveNote(noteDialog.company_id, note)}
      />
    </Box>
  );
}
