import React from "react";
import { Chip } from "@mui/material";

export default function ScoreBadge({ score }: { score: number }) {
  if (score >= 90) return <Chip size="small" label={score} color="success" />;
  if (score >= 80) return <Chip size="small" label={score} color="warning" />;
  return <Chip size="small" label={score} />;
}