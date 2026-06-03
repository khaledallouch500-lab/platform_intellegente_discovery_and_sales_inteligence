import React from "react";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";

export default function PageHeader({
  title,
  subtitle,
  chip,
  actions,
}: {
  title: string;
  subtitle?: string;
  chip?: string;
  actions?: { label: string; onClick: () => void; variant?: "contained" | "outlined"; icon?: React.ReactNode }[];
}) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      justifyContent="space-between"
      alignItems={{ xs: "flex-start", md: "center" }}
      spacing={2}
      sx={{ mb: 2 }}
    >
      <Box>
        <Typography variant="h4">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4, maxWidth: 820 }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      <Stack direction="row" spacing={1} alignItems="center">
        {chip && <Chip label={chip} variant="outlined" />}
        {actions?.map((a) => (
          <Button key={a.label} variant={a.variant ?? "outlined"} startIcon={a.icon} onClick={a.onClick}>
            {a.label}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}