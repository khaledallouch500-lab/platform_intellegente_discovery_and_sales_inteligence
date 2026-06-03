import { Box, Card, CardContent, Chip, Typography } from "@mui/material";
import React from "react";

type Level = "INFO" | "WARNING" | "ERROR";
type Notif = { id: string; title: string; desc: string; date: string; level: Level };

const color = (l: Level) => (l === "ERROR" ? "error" : l === "WARNING" ? "warning" : "default");

const DATA: Notif[] = [
  { id: "n1", title: "New hot lead detected", desc: "Confoline scored 92 (Hot).", date: "2026-03-01 10:20", level: "INFO" },
  { id: "n2", title: "Scraping warning", desc: "LinkedIn source rate-limit detected.", date: "2026-03-01 12:10", level: "WARNING" },
  { id: "n3", title: "Job failed", desc: "Discovery run run-002 failed (timeout).", date: "2026-03-01 12:12", level: "ERROR" },
];

export default function Notifications() {
  return (
    <Box>
      <Typography variant="h4" fontWeight={900} sx={{ mb: 2 }}>
        Notifications
      </Typography>

      <Box sx={{ display: "grid", gap: 2 }}>
        {DATA.map((n) => (
          <Card key={n.id}>
            <CardContent sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
              <Box>
                <Typography fontWeight={900}>{n.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {n.desc}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {n.date}
                </Typography>
              </Box>
              <Chip label={n.level} color={color(n.level) as any} />
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
}