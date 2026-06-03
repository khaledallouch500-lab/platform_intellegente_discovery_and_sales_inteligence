import React from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import type { ScoringPreviewResponse, ScoringVersionItem } from "../../types/Scoring";
import { formatNum, getLabelColor, PRIMARY } from "./scoring-ui";

const DIM_KEYS = ["d1_score", "d2_score", "d3_score", "d4_score", "d5_score"] as const;
const DIM_LABELS: Record<string, string> = {
  d1_score: "Company Fit",
  d2_score: "Business Need",
  d3_score: "Financial Capacity",
  d4_score: "Timing Signals",
  d5_score: "Tech Maturity",
};

function DeltaChip({ delta }: { delta: number }) {
  const positive = delta > 0;
  const neutral = delta === 0;
  return (
    <Chip
      label={`${positive ? "+" : ""}${formatNum(delta)}`}
      size="small"
      sx={{
        fontWeight: 900,
        background: neutral ? "#F3F4F6" : positive ? "#DCFCE7" : "#FEE2E2",
        color: neutral ? "#6B7280" : positive ? "#166534" : "#B91C1C",
        fontSize: 12,
      }}
    />
  );
}

function ScoreGauge({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <Box sx={{ position: "relative", width: 80, height: 80, mx: "auto" }}>
      <svg viewBox="0 0 80 80" width={80} height={80}>
        <circle cx="40" cy="40" r="32" fill="none" stroke="#F0F0F0" strokeWidth="8" />
        <circle ?? cx="40"
          cy="40"
          r="32"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={`${(pct / 100) * 201} 201`}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <Box
      sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography sx={{ fontSize: 14, fontWeight: 950, color }}>
          {formatNum(value, 0)}
        </Typography>
      </Box>
    </Box>
  );
}

interface Props {
  versions: ScoringVersionItem[];
  previewCompanyId: string;
  previewVersion: number | "";
  previewing: boolean;
  preview: ScoringPreviewResponse | null;
  onCompanyIdChange: (v: string) => void;
  onVersionChange: (v: number | "") => void;
  onRunPreview: () => void;
}

export default function ScoringPreview({
  versions,
  previewCompanyId,
  previewVersion,
  previewing,
  preview,
  onCompanyIdChange,
  onVersionChange,
  onRunPreview,
}: Props) {
  return (
    <Box>
      {/* Input panel */}
      <Card
      sx={{
          borderRadius: 4,
          boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
          border: "1px solid rgba(15,23,42,0.05)",
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827", mb: 0.5 }}>
            Preview Simulation
          </Typography>
          <Typography sx={{ color: "#6B7280", fontSize: 13, mb: 2.5 }}>
            Compare the current active scoring with a draft version for a specific company. No real score will be changed.
          </Typography>

          <Grid container spacing={2} alignItems="flex-end">
            <Grid item xs={12} sm={5}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#6B7280", mb: 0.7 }}>
                Company ID
              </Typography>
              <TextField
      placeholder="e.g. 250f228b-39a6-414e-87c0-85d2e9d1d8b8"
                value={previewCompanyId}
                onChange={(e) => onCompanyIdChange(e.target.value)}
                fullWidth
        size="small"
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.5 } }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#6B7280", mb: 0.7 }}>
                Version to Simulate
              </Typography>
              <TextField
      select ?? value={previewVersion}
                onChange={(e) => onVersionChange(e.target.value === "" ? "" : Number(e.target.value))}
                fullWidth
        size="small"
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.5 } }}
              >
                <MenuItem value="">Select a version…</MenuItem>
                {versions.map((v) => (
                  <MenuItem key={v.version} value={v.version}>
                    Version {v.version} {v.is_active ? "· active" : "· draft"}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Button
      variant="contained"
                fullWidth ?? startIcon={<PlayCircleOutlineIcon />}
                onClick={onRunPreview}
                disabled={previewing}
                sx={{
                  background: PRIMARY,
                  borderRadius: 2.5,
                  fontWeight: 900,
                  py: 1.1,
                  boxShadow: `0 4px 16px ${PRIMARY}44`,
                  "&:hover": { background: "#5144D3" },
                }}
              >
                {previewing ? "Running…" : "Run Preview"}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Results */}
      {preview && (
        <>
          <Alert
      severity="info"
            icon={<InfoOutlinedIcon />}
            sx={{ mb: 3, borderRadius: 3, fontWeight: 700 }}
          >
            Preview only - No real score was changed. This is a simulation.
          </Alert>

          {/* Final score comparison */}
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} md={4}>
              <Card sx={{ borderRadius: 4, border: "1px solid #E5E7EB", textAlign: "center" }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.5px", mb: 1.5 }}>
                    Current Score
                  </Typography>
                  <ScoreGauge value={preview.diff.final_score.current} color="#6B7280" />
                  <Chip
      label={preview.diff.label.current || "-"}
                    sx={{
                      mt: 1.5,
                      fontWeight: 900,
                      background: getLabelColor(preview.diff.label.current).bg,
                      color: getLabelColor(preview.diff.label.current).color,
                    }}
                  />
                  <Typography sx={{ color: "#9CA3AF", fontSize: 11, mt: 1 }}>
                    v{preview.active_version}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card
      sx={{
                  borderRadius: 4,
                  border: `2px solid ${PRIMARY}44`,
                  background: "#FAFBFF",
                  textAlign: "center",
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.5px", mb: 0.5 }}>
                    Delta
                  </Typography>
                  <Typography
      sx={{
                      fontSize: 44,
                      fontWeight: 950,
                      color: preview.diff.final_score.delta > 0 ? "#16A34A" : preview.diff.final_score.delta < 0 ? "#DC2626" : "#6B7280",
                      lineHeight: 1,
                      mt: 1,
                    }}
                  >
                    {preview.diff.final_score.delta > 0 ? "+" : ""}
                    {formatNum(preview.diff.final_score.delta)}
                  </Typography>
                  <Typography sx={{ color: "#9CA3AF", fontSize: 12, mt: 1 }}>
                    {preview.diff.label.changed ? "Label changed" : "Label unchanged"}
                  </Typography>
                  <Typography sx={{ color: "#9CA3AF", fontSize: 11 }}>
                    {preview.diff.recommended_service.changed ? "Service changed" : "Service unchanged"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card sx={{ borderRadius: 4, border: `1px solid ${PRIMARY}33`, textAlign: "center" }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.5px", mb: 1.5 }}>
                    Simulated Score
                  </Typography>
                  <ScoreGauge value={preview.diff.final_score.simulated} color={PRIMARY} />
                  <Chip
      label={preview.diff.label.simulated || "-"}
                    sx={{
                      mt: 1.5,
                      fontWeight: 900,
                      background: getLabelColor(preview.diff.label.simulated).bg,
                      color: getLabelColor(preview.diff.label.simulated).color,
                    }}
                  />
                  <Typography sx={{ color: "#9CA3AF", fontSize: 11, mt: 1 }}>
                    v{preview.simulated_version}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Dimension breakdown */}
          <Card sx={{ borderRadius: 4, border: "1px solid rgba(15,23,42,0.05)", boxShadow: "0 4px 24px rgba(15,23,42,0.07)" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#111827", mb: 2 }}>
                Dimension Breakdown
              </Typography>
              <Stack spacing={1.5}>
                {DIM_KEYS.map((key) => {
                  const item = preview.diff[key];
                  return (
                    <Box
      key={key}
                      sx={{
                        p: 1.8,
                        borderRadius: 3,
                        background: "#FAFBFF",
                        border: "1px solid #F0F0F7",
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography sx={{ fontWeight: 800, color: "#374151", fontSize: 14 }}>
                          {DIM_LABELS[key] ?? key}
                        </Typography>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Typography sx={{ color: "#6B7280", fontSize: 13, fontWeight: 700 }}>
                            {formatNum(item.current)} → {formatNum(item.simulated)}
                          </Typography>
                          <DeltaChip delta={item.delta} />
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}

                <Divider sx={{ my: 0.5 }} />

                {[
                  { key: "raw_score" as const, label: "Raw Score" },
                  { key: "confidence_factor" as const, label: "Confidence Factor" },
                  { key: "crisis_penalty" as const, label: "Crisis Penalty" },
                ].map(({ key, label }) => {
                  const item = preview.diff[key];
                  return (
                    <Box
      key={key}
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        background: "#F9FAFB",
                        border: "1px solid #E5E7EB",
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography sx={{ fontWeight: 700, color: "#6B7280", fontSize: 13 }}>
                          {label}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography sx={{ color: "#374151", fontSize: 13 }}>
                            {formatNum(item.current)} → {formatNum(item.simulated)}
                          </Typography>
                          <DeltaChip delta={item.delta} />
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}

      {!preview && !previewing && (
        <Box
      sx={{
            textAlign: "center",
            py: 10,
            color: "#9CA3AF",
            border: "2px dashed #E5E7EB",
            borderRadius: 4,
          }}
        >
          <PlayCircleOutlineIcon sx={{ fontSize: 40, mb: 1, color: "#D1D5DB" }} />
          <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
            Enter a company ID and select a version to run a preview simulation.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
