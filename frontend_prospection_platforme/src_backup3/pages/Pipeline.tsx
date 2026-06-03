// src/pages/Pipeline.tsx "” Kanban pipeline connecté aux vrais prospects
import React, { useMemo, useState } from "react";
import {
  Box, Card, CardContent, Chip, Stack, Typography, Button,
  TextField, InputAdornment, CircularProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import { useNavigate } from "react-router-dom";
import useProspects from "../hooks/useProspects";
import type { Prospect } from "../types/Prospect";

const PURPLE = "#6B5CE7";
const GREEN  = "#22C55E";
const ORANGE = "#F97316";

type KanbanStage = {
  key: string;
  label: string;
  color: string;
  bg: string;
};

const STAGES: KanbanStage[] = [
  { key: "HOT",       label: "HOT",       color: "#D97706", bg: "#FEF3C7" },
  { key: "QUALIFIED", label: "QUALIFIED", color: "#16A34A", bg: "#DCFCE7" },
  { key: "NEW",       label: "NEW",       color: "#6B7280", bg: "#F3F4F6" },
];

function scoreColor(score: number) {
  if (score >= 75) return GREEN;
  if (score >= 45) return ORANGE;
  return PURPLE;
}

function ProspectCard({ p, onOpen }: { p: Prospect; onOpen: (p: Prospect) => void }) {
  return (
    <Card
      sx={{ borderRadius: 2, mb: 1, cursor: "pointer", boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
        "&:hover": { boxShadow: "0 4px 12px rgba(0,0,0,0.12)", transform: "translateY(-1px)", transition: "all 0.15s" } }}
      onClick={() => onOpen(p)}
    >
      <CardContent sx={{ p: "12px !important" }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#111827", mb: 0.3 }} noWrap>{p.company}</Typography>
        {(p.industry || p.sector) && (
          <Typography sx={{ fontSize: 11, color: "#9CA3AF" }} noWrap>{p.industry || p.sector}</Typography>
        )}
        <Stack direction="row" justifyContent="space-between" alignItems="center" mt={1}>
          <Typography sx={{ fontSize: 11, color: "#9CA3AF" }}>{p.country || "—"}</Typography>
          <Typography sx={{ fontSize: 14, fontWeight: 900, color: scoreColor(p.score) }}>{p.score}</Typography>
        </Stack>
        {p.cluster_label && (
          <Chip label={p.cluster_label} size="small"
            sx={{ mt: 0.8, fontSize: 10, height: 18, background: "#EDE9FE", color: PURPLE }} />
        )}
      </CardContent>
    </Card>
  );
}

export default function Pipeline() {
  const navigate = useNavigate();
  const { prospects, loading } = useProspects();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return prospects;
    return prospects.filter(p =>
      p.company.toLowerCase().includes(q) ||
      (p.country || "").toLowerCase().includes(q) ||
      (p.industry || "").toLowerCase().includes(q)
    );
  }, [prospects, search]);

  const grouped = useMemo(() => {
    const map: Record<string, Prospect[]> = { HOT: [], QUALIFIED: [], NEW: [] };
    filtered.forEach(p => {
      const key = p.stage in map ? p.stage : "NEW";
      map[key].push(p);
    });
    // Sort each group by score desc
  Object.values(map).forEach(arr => arr.sort((a, b) => b.score - a.score));
    return map;
  }, [filtered]);

  const handleOpen = (p: Prospect) => {
    navigate(`/prospects/${p.id}`);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={900}>Pipeline</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            Vue Kanban de vos prospects par statut.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddCircleOutlineIcon />}
          onClick={() => navigate("/new-discovery")}
          sx={{ fontWeight: 700, borderRadius: "10px" }}>
          Nouvelle Discovery
        </Button>
      </Stack>

      <Box sx={{ mb: 2 }}>
        <TextField
      placeholder="Rechercher un prospect..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{ width: 320 }}
          InputProps={{
            startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: "text.disabled", fontSize: 18 }} /></InputAdornment>,
          }}
        />
      </Box>

      {loading ? (
        <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={36} />
        </Box>
      ) : prospects.length === 0 ? (
        <Card sx={{ borderRadius: 3, py: 6, textAlign: "center" }}>
          <CardContent>
            <Typography sx={{ color: "#6B7280", fontWeight: 600, mb: 0.5 }}>Aucun prospect disponible</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
              Lancez une discovery pour alimenter votre pipeline.
            </Typography>
            <Button variant="contained" onClick={() => navigate("/new-discovery")} sx={{ fontWeight: 700 }}>
              Nouvelle Discovery
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="flex-start">
          {STAGES.map((stage) => {
            const cards = grouped[stage.key] || [];
            return (
              <Box key={stage.key} sx={{ flex: 1, minWidth: 0 }}>
                {/* Stage header */}
                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}
                  sx={{ px: 1.5, py: 1, borderRadius: 2, background: stage.bg }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: "50%", background: stage.color }} />
                  <Typography sx={{ fontSize: 12, fontWeight: 800, color: stage.color }}>{stage.label}</Typography>
                  <Chip label={cards.length} size="small"
                    sx={{ ml: "auto", height: 18, fontSize: 11, background: "rgba(0,0,0,0.08)", color: stage.color }} />
                </Stack>

                {/* Cards */}
                <Box sx={{ minHeight: 80 }}>
                  {cards.length === 0 ? (
                    <Box sx={{ py: 3, textAlign: "center", border: "1px dashed #E5E7EB", borderRadius: 2 }}>
                      <Typography sx={{ fontSize: 12, color: "#D1D5DB" }}>Aucun prospect</Typography>
                    </Box>
                  ) : (
                    cards.map(p => <ProspectCard key={p.id} p={p} onOpen={handleOpen} />)
                  )}
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
