// src/components/HighlightedSearch.tsx — Sans suggestions statiques
import React, { useState } from "react";
import {
  Box, InputAdornment, TextField, IconButton, Paper, Stack, Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import NorthEastIcon from "@mui/icons-material/NorthEast";

type Props = {
  onSearch: (q: string) => void;
};

export default function HighlightedSearch({ onSearch }: Props) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);

  const go = () => {
    const v = q.trim();
    if (!v) return;
    onSearch(v);
    setQ("");
  };

  const hints = [
    "Entrez une URL (ex: https://example.com)",
    "ou un nom d'entreprise (ex: Salesforce)",
  ];

  return (
    <Box sx={{ position: "relative" }}>
      <TextField
        fullWidth
        placeholder="URL ou nom d'entreprise à analyser…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        onKeyDown={(e) => e.key === "Enter" && go()}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: "text.disabled" }} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={go} disabled={!q.trim()} size="small">
                <NorthEastIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {focused && !q.trim() && (
        <Paper
          elevation={4}
          sx={{
            position: "absolute", top: "100%", left: 0, right: 0, zIndex: 1200,
            mt: 0.5, borderRadius: 2, overflow: "hidden",
          }}
        >
          <Stack spacing={0}>
            {hints.map((hint, i) => (
              <Box key={i} sx={{ px: 2, py: 1.2, borderBottom: i < hints.length - 1 ? "1px solid #F3F4F6" : "none" }}>
                <Typography sx={{ fontSize: 12, color: "#9CA3AF" }}>{hint}</Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Box>
  );
}