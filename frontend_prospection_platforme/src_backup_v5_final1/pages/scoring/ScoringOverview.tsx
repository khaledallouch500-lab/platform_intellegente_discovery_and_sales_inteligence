import React from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import ScienceIcon from "@mui/icons-material/Science";
import TuneIcon from "@mui/icons-material/Tune";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import HistoryIcon from "@mui/icons-material/History";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import type { ScoringConfig, ScoringVersionItem } from "../../types/Scoring";
import { formatNum, PRIMARY, ValidityBadge } from "./scoring-ui";

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  tone = PRIMARY,
}: {
  title: string;
  value: React.ReactNode;
  subtitle: string;
  icon: React.ReactNode;
  tone?: string;
}) {
  return (
    <Card
      sx={{
        borderRadius: 4,
        boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
        border: "1px solid rgba(15,23,42,0.05)",
        height: "100%",
        transition: "transform 0.15s, box-shadow 0.15s",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 8px 32px rgba(15,23,42,0.12)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography sx={{ color: "#6B7280", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {title}
            </Typography>
            <Typography sx={{ color: "#111827", fontSize: 30, fontWeight: 950, mt: 0.5, lineHeight: 1 }}>
              {value}
            </Typography>
            <Typography sx={{ color: "#9CA3AF", fontSize: 12, mt: 0.6 }}>
              {subtitle}
            </Typography>
          </Box>
          <Box
      sx={{
              width: 44,
              height: 44,
              borderRadius: 3,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: tone,
              background: `${tone}18`,
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

interface Props {
  config: ScoringConfig | null;
  versions: ScoringVersionItem[];
  totalWeight: number;
  isWeightValid: boolean;
  totalMaxPts: number;
  onDuplicate: () => void;
  onNavigate: (section: string) => void;
  duplicating: boolean;
}

export default function ScoringOverview({
  config,
  versions,
  totalWeight,
  isWeightValid,
  totalMaxPts,
  onDuplicate,
  onNavigate,
  duplicating,
}: Props) {
  const dimensions = config?.dimensions ?? [];
  const activeVersionNum = config?.active_version ?? "-";

  return (
    <Box>
      {/* KPIs */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <KpiCard
      title="Active Version"
            value={activeVersionNum}
            subtitle="Current Gold configuration"
            icon={<CheckCircleIcon />}
            tone="#16A34A"
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <KpiCard
      title="Total Weight"
            value={`${formatNum(totalWeight, 0)}%`}
            subtitle={isWeightValid ? "Valid distribution" : "Must equal 100%"}
            icon={isWeightValid ? <TrendingUpIcon /> : <WarningAmberIcon />}
            tone={isWeightValid ? "#16A34A" : "#DC2626"}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <KpiCard
      title="Max Points"
            value={formatNum(totalMaxPts, 0)}
            subtitle="Total configurable score base"
            icon={<ScienceIcon />}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <KpiCard
      title="Versions"
            value={versions.length}
            subtitle="Active and draft configs"
            icon={<TuneIcon />}
          />
        </Grid>
      </Grid>

      {!isWeightValid && (
        <Alert
      severity="warning"
          icon={<WarningAmberIcon />}
          sx={{ mb: 3, borderRadius: 3, fontWeight: 700 }}
        >
          Total weight is {formatNum(totalWeight)}%. Configuration must equal 100% before activation.
        </Alert>
      )}

      {/* Dimension Overview Cards */}
      <Card
      sx={{
          borderRadius: 4,
          boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
          border: "1px solid rgba(15,23,42,0.05)",
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
            <Box>
              <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#111827" }}>
                Dimensions Overview
              </Typography>
              <Typography sx={{ color: "#6B7280", fontSize: 13 }}>
                D1–D5 weight distribution and health
              </Typography>
            </Box>
            <ValidityBadge valid={isWeightValid} label={isWeightValid ? "Config valid" : "Config invalid"} />
          </Stack>

          <Grid container spacing={2}>
            {dimensions.map((dim, idx) => {
              const weight = Number(dim.weight_pct ?? 0);
              const colors = ["#6254E8", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];
              const color = colors[idx % colors.length];
              return (
                <Grid item xs={12} md={6} key={dim.key}>
                  <Box
      sx={{
                      p: 2,
                      borderRadius: 3,
                      border: "1px solid #F0F0F7",
                      background: "#FAFBFF",
                      transition: "border-color 0.15s",
                      "&:hover": { borderColor: color + "44" },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box
      sx={{
                            width: 32,
                            height: 32,
                            borderRadius: 2,
                            background: `${color}18`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Typography sx={{ fontSize: 11, fontWeight: 900, color }}>
                            {dim.key.toUpperCase()}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography sx={{ fontWeight: 800, color: "#111827", fontSize: 14, lineHeight: 1 }}>
                            {dim.label}
                          </Typography>
                          <Typography sx={{ color: "#9CA3AF", fontSize: 11, mt: 0.2 }}>
                            {dim.criteria.length} criteria · {dim.criteria.reduce((s, c) => s + c.rules.length, 0)} rules
                          </Typography>
                        </Box>
                      </Stack>
                      <Chip
      label={`${formatNum(weight, 0)}%`}
                        size="small"
                        sx={{ background: `${color}18`, color, fontWeight: 900 }}
                      />
                    </Stack>
                    <LinearProgress
      variant="determinate"
                      value={Math.max(0, Math.min(100, weight))}
                      sx={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: "#EEEEEE",
                        "& .MuiLinearProgress-bar": {
                          borderRadius: 999,
                          background: `linear-gradient(90deg, ${color}, ${color}99)`,
                        },
                      }}
                    />
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card
      sx={{
          borderRadius: 4,
          boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
          border: "1px solid rgba(15,23,42,0.05)",
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#111827", mb: 0.5 }}>
            Quick Actions
          </Typography>
          <Typography sx={{ color: "#6B7280", fontSize: 13, mb: 2.5 }}>
            Common configuration tasks
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Button
      variant="contained"
              startIcon={<ContentCopyIcon />}
              onClick={onDuplicate}
              disabled={duplicating}
              sx={{
                background: PRIMARY,
                borderRadius: 3,
                fontWeight: 900,
                px: 3,
                boxShadow: `0 4px 16px ${PRIMARY}44`,
                "&:hover": { background: "#5144D3" },
              }}
            >
              {duplicating ? "Duplicating…" : "Duplicate Active Config"}
            </Button>
            <Button
      variant="outlined"
              startIcon={<PlayCircleOutlineIcon />}
              onClick={() => onNavigate("preview")}
              sx={{ borderRadius: 3, fontWeight: 900, borderColor: PRIMARY, color: PRIMARY }}
            >
              Open Preview
            </Button>
            <Button
      variant="outlined"
              startIcon={<HistoryIcon />}
              onClick={() => onNavigate("versions")}
              sx={{ borderRadius: 3, fontWeight: 900 }}
            >
              View Versions
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
