import React from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import SaveIcon from "@mui/icons-material/Save";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import type { ScoringDimension } from "../../types/Scoring";
import { formatNum, PRIMARY } from "./scoring-ui";

const DIM_COLORS = ["#6254E8", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];
const DIM_LABELS: Record<string, string> = {
  d1: "Company Fit / ICP Fit",
  d2: "Business Need / Pain Detection",
  d3: "Financial Capacity",
  d4: "Timing / Buying Signals",
  d5: "Technology & Digital Maturity",
};

function DimCard({
  dimension,
  color,
  onChange,
}: {
  dimension: ScoringDimension;
  color: string;
  onChange: (updated: ScoringDimension) => void;
}) {
  const weight = Number(dimension.weight_pct ?? 0);
  const totalRules = dimension.criteria.reduce((s, c) => s + c.rules.length, 0);

  return (
    <Card
      sx={{
        borderRadius: 4,
        boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
        border: `1px solid ${color}22`,
        height: "100%",
        transition: "box-shadow 0.15s",
        "&:hover": { boxShadow: `0 8px 32px ${color}22` },
      }}
    >
      <Box
      sx={{
          height: 5,
          borderRadius: "16px 16px 0 0",
          background: `linear-gradient(90deg, ${color}, ${color}88)`,
        }}
      />
      <CardContent sx={{ p: 2.5 }}>
        {/* Header */}
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
          <Box
      sx={{
              width: 40,
              height: 40,
              borderRadius: 2.5,
              background: `${color}18`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Typography sx={{ fontSize: 13, fontWeight: 900, color }}>
              {dimension.key.toUpperCase()}
            </Typography>
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 900, color: "#111827", fontSize: 15, lineHeight: 1.2 }}>
              {DIM_LABELS[dimension.key] ?? dimension.label}
            </Typography>
            <Typography sx={{ color: "#9CA3AF", fontSize: 11, mt: 0.3 }}>
              {dimension.criteria.length} criteria · {totalRules} rules
            </Typography>
          </Box>
        </Stack>

        {/* Weight */}
        <Box sx={{ mb: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.8 }}>
            <Typography sx={{ fontSize: 12, color: "#6B7280", fontWeight: 700 }}>
              Weight (%)
            </Typography>
            <Typography sx={{ fontSize: 18, fontWeight: 900, color }}>
              {formatNum(weight, 0)}%
            </Typography>
          </Stack>
          <TextField
      type="number"
            size="small"
            fullWidth ?? value={dimension.weight_pct}
            onChange={(e) => onChange({ ...dimension, weight_pct: Number(e.target.value) })}
            inputProps={{ min: 0, max: 100, step: 1 }}
            sx={{
              mb: 1,
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                "&.Mui-focused fieldset": { borderColor: color },
              },
            }}
          />
          <LinearProgress
      variant="determinate"
            value={Math.max(0, Math.min(100, weight))}
            sx={{
              height: 8,
              borderRadius: 999,
              backgroundColor: "#F0F0F0",
              "& .MuiLinearProgress-bar": {
                borderRadius: 999,
                background: `linear-gradient(90deg, ${color}, ${color}88)`,
              },
            }}
          />
        </Box>

        {/* Max pts */}
        <Box>
          <Typography sx={{ fontSize: 12, color: "#6B7280", fontWeight: 700, mb: 0.8 }}>
            Max Points
          </Typography>
          <TextField
      type="number"
            size="small"
            fullWidth ?? value={dimension.max_pts}
            onChange={(e) => onChange({ ...dimension, max_pts: Number(e.target.value) })}
            inputProps={{ min: 0, max: 200, step: 1 }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                "&.Mui-focused fieldset": { borderColor: color },
              },
            }}
          />
        </Box>
      </CardContent>
    </Card>
  );
}

interface Props {
  dimensions: ScoringDimension[];
  totalWeight: number;
  isWeightValid: boolean;
  totalMaxPts: number;
  saving: boolean;
  onDimensionChange: (d: ScoringDimension) => void;
  onSaveDraft: () => void;
}

export default function ScoringDimensions({
  dimensions,
  totalWeight,
  isWeightValid,
  totalMaxPts,
  saving,
  onDimensionChange,
  onSaveDraft,
}: Props) {
  const remaining = 100 - totalWeight;

  return (
    <Box>
      {/* Total weight meter */}
      <Card
      sx={{
          borderRadius: 4,
          boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
          border: "1px solid rgba(15,23,42,0.05)",
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} spacing={2}>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography sx={{ fontWeight: 900, color: "#111827", fontSize: 16 }}>
                  Total Weight Distribution
                </Typography>
                <Typography
      sx={{
                    fontSize: 22,
                    fontWeight: 950,
                    color: isWeightValid ? "#16A34A" : "#DC2626",
                  }}
                >
                  {formatNum(totalWeight, 0)}%
                </Typography>
              </Stack>
              <LinearProgress
      variant="determinate"
                value={Math.max(0, Math.min(100, totalWeight))}
                sx={{
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: "#F0F0F0",
                  "& .MuiLinearProgress-bar": {
                    borderRadius: 999,
                    background: isWeightValid
                      ? "linear-gradient(90deg, #16A34A, #4ADE80)"
                      : totalWeight > 100
                      ? "linear-gradient(90deg, #DC2626, #F87171)"
                      : `linear-gradient(90deg, ${PRIMARY}, #8B5CF6)`,
                  },
                }}
              />
              {!isWeightValid && (
                <Typography sx={{ fontSize: 12, color: "#DC2626", mt: 0.7, fontWeight: 700 }}>
                  {remaining > 0 ? `${formatNum(remaining, 0)}% remaining to allocate` : `${formatNum(-remaining, 0)}% over-allocated`}
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
              <Box sx={{ textAlign: "center" }}>
                <Typography sx={{ fontSize: 11, color: "#9CA3AF", fontWeight: 700 }}>MAX PTS</Typography>
                <Typography sx={{ fontSize: 20, fontWeight: 900, color: "#111827" }}>
                  {formatNum(totalMaxPts, 0)}
                </Typography>
              </Box>
              <Button
      variant="contained"
                startIcon={<SaveIcon />}
                onClick={onSaveDraft}
                disabled={saving || !isWeightValid}
                sx={{
                  background: PRIMARY,
                  borderRadius: 3,
                  fontWeight: 900,
                  px: 3,
                  boxShadow: isWeightValid ? `0 4px 16px ${PRIMARY}44` : "none",
                  "&:hover": { background: "#5144D3" },
                  "&.Mui-disabled": { background: "#E5E7EB", color: "#9CA3AF" },
                }}
              >
                {saving ? "Saving…" : "Save Draft"}
              </Button>
            </Stack>
          </Stack>

          {!isWeightValid && (
            <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mt: 2, borderRadius: 3 }}>
              Total weight must equal exactly 100% before you can save a draft.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Dimension cards */}
      <Grid container spacing={2.5}>
        {dimensions.map((dim, idx) => (
          <Grid item xs={12} md={6} key={dim.key}>
            <DimCard
      dimension={dim}
              color={DIM_COLORS[idx % DIM_COLORS.length]}
              onChange={onDimensionChange}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
