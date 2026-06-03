import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ShieldIcon from "@mui/icons-material/Shield";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import type { ScoringVersionItem } from "../../types/Scoring";
import { PRIMARY, ValidityBadge } from "./scoring-ui";

interface Props {
  versions: ScoringVersionItem[];
  activeVersion: number | null;
  validatedPreviewVersion: number | null;
  isWeightValid: boolean;
  saving: boolean;
  onActivateVersion: (version: number) => void;
}

export default function ScoringActivation({
  versions,
  activeVersion,
  validatedPreviewVersion,
  isWeightValid,
  saving,
  onActivateVersion,
}: Props) {
  const [selectedDraft, setSelectedDraft] = useState<number | "">("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const draftVersions = versions.filter((v) => !v.is_active);
  const selectedVersionItem = versions.find((v) => v.version === Number(selectedDraft));
  const isPreviewValidated = selectedDraft !== "" && validatedPreviewVersion === Number(selectedDraft);
  const canActivate = selectedDraft !== "" && Number(selectedDraft) !== activeVersion && isPreviewValidated;

  function handleConfirm() {
    if (selectedDraft !== "") {
      onActivateVersion(Number(selectedDraft));
      setConfirmOpen(false);
      setSelectedDraft("");
    }
  }

  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ mb: 3 }}>
        <Box
      sx={{
            width: 48,
            height: 48,
            borderRadius: 3,
            background: `${PRIMARY}18`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <RocketLaunchIcon sx={{ color: PRIMARY }} />
        </Box>
        <Box>
          <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#111827" }}>
            Activation Center
          </Typography>
          <Typography sx={{ color: "#6B7280", fontSize: 14 }}>
            Promote a draft configuration to active after a successful preview validation.
          </Typography>
        </Box>
      </Stack>

      <Stack spacing={3}>
        <Card
      sx={{
            borderRadius: 4,
            border: "1.5px solid #BBF7D0",
            background: "#FAFFFE",
            boxShadow: "0 4px 24px rgba(22,163,74,0.08)",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
      sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  background: "#DCFCE7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckCircleIcon sx={{ color: "#16A34A" }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#166534" }}>
                  CURRENTLY ACTIVE
                </Typography>
                <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#111827" }}>
                  Version {activeVersion ?? "-"}
                </Typography>
              </Box>
              <ValidityBadge
      valid={isWeightValid}
                label={isWeightValid ? "Config valid" : "Config invalid"}
              />
            </Stack>
          </CardContent>
        </Card>

        <Card
      sx={{
            borderRadius: 4,
            border: "1px solid rgba(15,23,42,0.06)",
            boxShadow: "0 4px 24px rgba(15,23,42,0.07)",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Typography sx={{ fontSize: 16, fontWeight: 900, color: "#111827", mb: 0.5 }}>
              Select Draft to Activate
            </Typography>
            <Typography sx={{ color: "#6B7280", fontSize: 13, mb: 2 }}>
              Only draft versions are shown. The selected version must be previewed before activation.
            </Typography>

            {draftVersions.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 3 }}>
                No draft versions available. Duplicate the active configuration to create one.
              </Alert>
            ) : (
              <TextField
      select ?? value={selectedDraft}
                onChange={(e) => setSelectedDraft(e.target.value === "" ? "" : Number(e.target.value))}
                fullWidth
        size="small"
                label="Draft version"
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.5 }, mb: selectedVersionItem ? 2 : 0 }}
              >
                <MenuItem value="">Choose a draft version...</MenuItem>
                {draftVersions.map((v) => (
                  <MenuItem key={v.version} value={v.version}>
                    Version {v.version} - {v.rows_count} rows - {v.total_weight_pct}% weight
                  </MenuItem>
                ))}
              </TextField>
            )}

            {selectedVersionItem && (
              <Box
      sx={{
                  p: 2,
                  borderRadius: 3,
                  background: "#F9FAFB",
                  border: "1px solid #E5E7EB",
                }}
              >
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#374151", mb: 0.5 }}>
                  Selected: Version {selectedVersionItem.version}
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Chip label={`${selectedVersionItem.rows_count} rows`} size="small" />
                  <Chip label={`${selectedVersionItem.total_weight_pct}% weight`} size="small" />
                  <Chip label={`${selectedVersionItem.total_max_pts} max pts`} size="small" />
                  <Chip
      label={selectedVersionItem.total_weight_pct === 100 ? "Weight valid" : "Weight invalid"}
                    size="small"
                    sx={{
                      background: selectedVersionItem.total_weight_pct === 100 ? "#DCFCE7" : "#FEE2E2",
                      color: selectedVersionItem.total_weight_pct === 100 ? "#166534" : "#B91C1C",
                      fontWeight: 700,
                    }}
                  />
                  <Chip
      label={isPreviewValidated ? "Preview validated" : "Preview required"}
                    size="small"
                    sx={{
                      background: isPreviewValidated ? "#DCFCE7" : "#FEF3C7",
                      color: isPreviewValidated ? "#166534" : "#92400E",
                      fontWeight: 700,
                    }}
                  />
                </Stack>

                {!isPreviewValidated && (
                  <Alert severity="warning" sx={{ borderRadius: 3, mt: 2 }}>
                    Run Preview Simulation for version {selectedVersionItem.version} before activation.
                  </Alert>
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        <Card
      sx={{
            borderRadius: 4,
            border: "1.5px solid #FDE68A",
            background: "#FFFBEB",
            boxShadow: "0 4px 24px rgba(245,158,11,0.08)",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ mb: 2 }}>
              <WarningAmberIcon sx={{ color: "#D97706", mt: 0.2 }} />
              <Box>
                <Typography sx={{ fontWeight: 900, color: "#92400E", mb: 0.5 }}>
                  Activation Warning
                </Typography>
                <Typography sx={{ color: "#92400E", fontSize: 13 }}>
                  Activating a new version affects all future Gold scoring runs. Existing saved scores are not recalculated automatically.
                </Typography>
              </Box>
            </Stack>

            <Button
      variant="contained"
              fullWidth ?? startIcon={<RocketLaunchIcon />}
              onClick={() => setConfirmOpen(true)}
              disabled={!canActivate || saving}
              sx={{
                background: canActivate ? PRIMARY : "#E5E7EB",
                color: canActivate ? "#fff" : "#9CA3AF",
                borderRadius: 3,
                fontWeight: 900,
                py: 1.3,
                fontSize: 15,
                boxShadow: canActivate ? `0 4px 16px ${PRIMARY}44` : "none",
                "&:hover": { background: canActivate ? "#5144D3" : "#E5E7EB" },
              }}
            >
              {saving ? "Activating..." : `Activate Version ${selectedDraft || "-"}`}
            </Button>
          </CardContent>
        </Card>

        <Card
      sx={{
            borderRadius: 4,
            border: "1px solid rgba(15,23,42,0.06)",
            boxShadow: "0 4px 24px rgba(15,23,42,0.05)",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
              <ShieldIcon sx={{ color: "#6B7280", fontSize: 18 }} />
              <Typography sx={{ fontWeight: 900, color: "#374151", fontSize: 14 }}>
                Activation Guidelines
              </Typography>
            </Stack>
            <Stack spacing={0.8}>
              {[
                "Only one version can be active at a time.",
                "A successful Preview Simulation is required before activation.",
                "The active version applies to all future Gold scoring pipeline runs.",
                "Existing company scores are preserved until the pipeline runs again.",
                "A confirmation dialog is always shown before activation.",
                "Draft versions remain accessible after activation.",
              ].map((rule, i) => (
                <Stack key={i} direction="row" spacing={1} alignItems="flex-start">
                  <Box
      sx={{
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: "#D1D5DB",
                      mt: 0.9,
                      flexShrink: 0,
                    }}
                  />
                  <Typography sx={{ color: "#6B7280", fontSize: 13 }}>{rule}</Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Dialog
      open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        PaperProps={{ sx: { borderRadius: 4, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 900, fontSize: 20 }}>
          Confirm Activation
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            You are about to activate <strong>Version {selectedDraft}</strong> as the new Gold scoring configuration. This version has been previewed successfully in the current session.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmOpen(false)} sx={{ borderRadius: 2.5, fontWeight: 800 }}>
            Cancel
          </Button>
          <Button
      variant="contained"
            onClick={handleConfirm}
            sx={{
              background: PRIMARY,
              borderRadius: 2.5,
              fontWeight: 900,
              "&:hover": { background: "#5144D3" },
            }}
          >
            Yes, Activate v{selectedDraft}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
