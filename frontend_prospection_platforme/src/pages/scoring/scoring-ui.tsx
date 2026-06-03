import React from "react";
import { Box, Chip, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

export const PRIMARY = "#6254E8";
export const BG = "#F5F7FB";
export const SIDEBAR_W = 220;

export function formatNum(value: unknown, digits = 2): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "-";
  return n.toFixed(digits).replace(".", ",");
}

export function getLabelColor(label?: string) {
  const v = String(label ?? "").toUpperCase();
  if (v === "HOT") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (v === "WARM") return { bg: "#FEF3C7", color: "#B45309" };
  if (v === "COLD") return { bg: "#EFF6FF", color: "#1D4ED8" };
  return { bg: "#E5E7EB", color: "#374151" };
}

export function safeParamDisplay(val: unknown): React.ReactNode {
  if (val === null || val === undefined) return <em style={{ color: "#9CA3AF" }}>null</em>;
  if (typeof val === "boolean") return String(val);
  if (typeof val === "number" || typeof val === "string") return String(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return <em style={{ color: "#9CA3AF" }}>[]</em>;
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.4 }}>
        {val.slice(0, 6).map((item, i) => (
          <Chip
      key={i}
            label={typeof item === "object" ? JSON.stringify(item) : String(item)}
            size="small"
            sx={{ fontSize: 11, height: 20, background: "#EEF2FF", color: PRIMARY }}
          />
        ))}
        {val.length > 6 && (
          <Chip
      label={`+${val.length - 6}`}
            size="small"
            sx={{ fontSize: 11, height: 20, background: "#F3F4F6", color: "#6B7280" }}
          />
        )}
      </Box>
    );
  }
  if (typeof val === "object") {
    return (
      <Box
      component="pre"
        sx={{
          fontSize: 11,
          color: "#374151",
          background: "#F9FAFB",
          border: "1px solid #E5E7EB",
          borderRadius: 1,
          p: 0.7,
          m: 0,
          overflow: "auto",
          maxHeight: 80,
          fontFamily: "monospace",
        }}
      >
        {JSON.stringify(val, null, 2)}
      </Box>
    );
  }
  return String(val);
}

export function ValidityBadge({ valid, label }: { valid: boolean; label: string }) {
  return (
    <Chip
      icon={
        valid ? (
          <CheckCircleIcon sx={{ fontSize: 14, color: "#16A34A !important" }} />
        ) : (
          <WarningAmberIcon sx={{ fontSize: 14, color: "#D97706 !important" }} />
        )
      }
      label={label}
      sx={{
        background: valid ? "#ECFDF5" : "#FFFBEB",
        color: valid ? "#166534" : "#92400E",
        fontWeight: 800,
        fontSize: 12,
        border: `1px solid ${valid ? "#BBF7D0" : "#FDE68A"}`,
      }}
    />
  );
}

export function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography
      sx={{
          fontSize: 26,
          fontWeight: 950,
          color: "#111827",
          letterSpacing: "-0.5px",
        }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ color: "#6B7280", fontSize: 14, mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Box
      sx={{
        py: 8,
        textAlign: "center",
        color: "#9CA3AF",
      }}
    >
      <Typography sx={{ fontSize: 15 }}>{message}</Typography>
    </Box>
  );
}
