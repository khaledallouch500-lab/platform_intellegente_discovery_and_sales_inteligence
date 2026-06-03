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
  Stack,
  Typography,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import ShieldIcon from "@mui/icons-material/Shield";
import type { ScoringVersionItem } from "../../types/Scoring";
import { formatNum, PRIMARY } from "./scoring-ui";

interface Props {
  versions: ScoringVersionItem[];
  activeVersion: number | null;
  validatedPreviewVersion: number | null;
  duplicating: boolean;
  saving: boolean;
  onDuplicate: () => void;
  onLoadVersion: (version: number | "active") => void;
  onActivateVersion: (version: number) => void;
}

export default function ScoringVersions({
  versions,
  activeVersion,
  validatedPreviewVersion,
  duplicating,
  saving,
  onDuplicate,
  onLoadVersion,
  onActivateVersion,
}: Props) {
  const [confirmVersion, setConfirmVersion] = useState<number | null>(null);

  const sorted = [...versions].sort((a, b) => b.version - a.version);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
            Version History
          </Typography>
          <Typography sx={{ color: "#6B7280", fontSize: 13 }}>
            {versions.length} configuration{versions.length !== 1 ? "s" : ""} - Active: v{activeVersion ?? "-"}
          </Typography>
        </Box>
        <Button
      variant="contained"
          startIcon={<ContentCopyIcon />}
          onClick={onDuplicate}
          disabled={duplicating}
          sx={{
            background: PRIMARY,
            borderRadius: 3,
            fontWeight: 900,
            boxShadow: `0 4px 16px ${PRIMARY}44`,
            "&:hover": { background: "#5144D3" },
          }}
        >
          {duplicating ? "Duplicating..." : "Duplicate Active"}
        </Button>
      </Stack>

      <Alert severity="info" icon={<ShieldIcon />} sx={{ mb: 3, borderRadius: 3 }}>
        Activation is locked until a successful Preview Simulation has been run for the same draft version.
      </Alert>

      <Stack spacing={2}>
        {sorted.map((v) => {
          const isActive = v.is_active;
          const isPreviewValidated = validatedPreviewVersion === v.version;

          return (
            <Card
      key={v.version}
              sx={{
                borderRadius: 4,
                boxShadow: isActive ? "0 4px 24px rgba(22,163,74,0.12)" : "0 4px 24px rgba(15,23,42,0.07)",
                border: isActive ? "1.5px solid #BBF7D0" : "1px solid rgba(15,23,42,0.06)",
                background: isActive ? "#FAFFFE" : "#fff",
                transition: "box-shadow 0.15s",
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box
      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 3,
                        background: isActive ? "#DCFCE7" : "#F3F4F6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {isActive ? (
                        <CheckCircleIcon sx={{ color: "#16A34A", fontSize: 22 }} />
                      ) : (
                        <Typography sx={{ fontWeight: 900, fontSize: 15, color: "#6B7280" }}>
                          v{v.version}
                        </Typography>
                      )}
                    </Box>
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography sx={{ fontWeight: 900, color: "#111827", fontSize: 17 }}>
                          Version {v.version}
                        </Typography>
                        <Chip
      label={isActive ? "Active" : "Draft"}
                          size="small"
                          sx={{
                            fontWeight: 900,
                            background: isActive ? "#BBF7D0" : "#E5E7EB",
                            color: isActive ? "#166534" : "#374151",
                          }}
                        />
                        {!isActive && (
                          <Chip
      label={isPreviewValidated ? "Preview validated" : "Preview required"}
                            size="small"
                            sx={{
                              fontWeight: 900,
                              background: isPreviewValidated ? "#DCFCE7" : "#FEF3C7",
                              color: isPreviewValidated ? "#166534" : "#92400E",
                            }}
                          />
                        )}
                      </Stack>
                      <Typography sx={{ color: "#6B7280", fontSize: 13, mt: 0.3 }}>
                        {v.rows_count} rows - weight {formatNum(v.total_weight_pct, 0)}% - max {formatNum(v.total_max_pts, 0)} pts
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1}>
                    <Button
      size="small"
                      variant="outlined"
                      startIcon={<FolderOpenIcon />}
                      onClick={() => onLoadVersion(v.version)}
                      sx={{ borderRadius: 2.5, fontWeight: 800, fontSize: 12 }}
                    >
                      Load
                    </Button>
                    {!isActive && (
                      <Button
      size="small"
                        variant="contained"
                        startIcon={<RocketLaunchIcon />}
                        onClick={() => setConfirmVersion(v.version)}
                        disabled={saving || !isPreviewValidated}
                        sx={{
                          background: isPreviewValidated ? PRIMARY : "#E5E7EB",
                          color: isPreviewValidated ? "#fff" : "#9CA3AF",
                          borderRadius: 2.5,
                          fontWeight: 800,
                          fontSize: 12,
                          boxShadow: "none",
                          "&:hover": { background: isPreviewValidated ? "#5144D3" : "#E5E7EB" },
                        }}
                      >
                        Activate
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          );
        })}

        {versions.length === 0 && (
          <Typography sx={{ color: "#9CA3AF", textAlign: "center", py: 6 }}>
            No versions found. Duplicate the active config to create a draft.
          </Typography>
        )}
      </Stack>

      <Dialog
      open={confirmVersion !== null}
        onClose={() => setConfirmVersion(null)}
        PaperProps={{ sx: { borderRadius: 4, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 900, fontSize: 20 }}>
          Activate Version {confirmVersion}?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            This version has a successful preview validation in the current session. Future Gold scoring runs will use this version after activation. Existing saved scores are not recalculated automatically.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmVersion(null)} sx={{ borderRadius: 2.5, fontWeight: 800 }}>
            Cancel
          </Button>
          <Button
      variant="contained"
            onClick={() => {
              if (confirmVersion !== null) {
                onActivateVersion(confirmVersion);
                setConfirmVersion(null);
              }
            }}
            sx={{ background: PRIMARY, borderRadius: 2.5, fontWeight: 900, "&:hover": { background: "#5144D3" } }}
          >
            Confirm Activation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
