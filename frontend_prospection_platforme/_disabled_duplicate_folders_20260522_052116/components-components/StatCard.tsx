import React from "react";
import { Card, CardContent, Stack, Typography, Box } from "@mui/material";

type StatCardProps = {
  title?: string;
  label?: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  color?: string;
  loading?: boolean;
  sublabel?: string;
  onClick?: () => void;
};

export default function StatCard({
  title,
  label,
  value,
  icon,
  color = "#6254E8",
  sublabel,
  onClick,
}: StatCardProps) {
  return (
    <Card
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: 4,
        border: "1px solid #E5E7EB",
        cursor: onClick ? "pointer" : "default",
        boxShadow: "0 14px 38px rgba(15,23,42,0.05)",
      }}
    >
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Box>
            <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 900, textTransform: "uppercase" }}>
              {title ?? label}
            </Typography>
            <Typography sx={{ fontSize: 28, fontWeight: 950, color: "#0F172A", mt: 0.6 }}>
              {value}
            </Typography>
            {sublabel && (
              <Typography sx={{ fontSize: 12, color: "#94A3B8", mt: 0.6 }}>
                {sublabel}
              </Typography>
            )}
          </Box>

          {icon && (
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 3,
                display: "grid",
                placeItems: "center",
                color,
                bgcolor: `${color}14`,
                "& svg": { fontSize: 22 },
              }}
            >
              {icon}
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
