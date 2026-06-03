import React from "react";
import { Card, CardContent, Stack, Typography, Chip } from "@mui/material";
import type { Prospect } from "../types/Prospect";
import ScoreBadge from "./ScoreBadge";
import { daysAgo } from "../utiles/formatDate";

type Props = {
  p: Prospect;
  onClick?: () => void;
};

export default function ProspectCard({ p, onClick }: Props) {

  const insights = Array.isArray(p.insights) ? p.insights : [];

  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: onClick ? "pointer" : "default",
        transition: "0.2s",
        "&:hover": {
          transform: "translateY(-4px)",
        },
      }}
    >
      <CardContent>

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
        >
          <div>
            <Typography fontWeight={900}>
              {p.company}
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              {p.industry} • {p.country} • {daysAgo(p.updatedAt)}
            </Typography>
          </div>

          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              size="small"
              label={p.stage}
              variant="outlined"
            />

            <ScoreBadge score={p.score} />
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          sx={{ mt: 1, flexWrap: "wrap" }}
        >
          {insights.slice(0, 3).map((x) => (
            <Chip
              key={x}
              size="small"
              label={x}
            />
          ))}
        </Stack>

      </CardContent>
    </Card>
  );
}