import React from "react";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export default function StatCard({
  title,
  value,
  sub,
  icon,
}: {
  title: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={900}>
              {title}
            </Typography>
            <Typography variant="h4" sx={{ mt: 0.6, fontWeight: 900 }}>
              {value}
            </Typography>
            {sub && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
                {sub}
              </Typography>
            )}
          </Box>

          {icon && (
            <Box
      sx={(t) => ({
                width: 46,
                height: 46,
                display: "grid",
                placeItems: "center",
                borderRadius: 3,
                background: `linear-gradient(135deg, ${alpha(t.palette.primary.main, 0.25)}, ${alpha(
                  t.palette.secondary.main,
                  0.22
                )})`,
                border: `1px solid ${alpha("#FFFFFF", 0.08)}`,
              })}
            >
              {icon}
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}