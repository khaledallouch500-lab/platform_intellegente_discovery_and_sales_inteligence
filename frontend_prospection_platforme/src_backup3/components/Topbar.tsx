import React from "react";
import {
  Box,
  Stack,
  Avatar,
  Typography,
  IconButton,
  InputBase,
  Badge,
  Button,
  Tooltip,
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useNavigate }       from "react-router-dom";

import type { User }                  from "../types/User";
import { normalizeRole, ROLE_LABELS } from "../types/User";

// ─── Theme tokens (matches Sidebar.tsx) ──────────────────────────────────────
const T = {
  topbarBg:    "rgba(255,255,255,0.92)",
  border:      "rgba(232,235,240,1)",
  textPrimary: "#0D1117",
  textMuted:   "#8491A8",
  searchBg:    "#F5F7FA",
  kbdBg:       "#E8EBF0",
  kbdText:     "#8491A8",
  activeColor: "#4F46E5",
  avatarBg:    "#EEF2FF",
  avatarText:  "#4F46E5",
  userPillBg:  "#F5F7FA",
  badgeColor:  "#E54D2E",
} as const;

// ─── User helper (single localStorage read) ───────────────────────────────────
function getCurrentUser(): User | null {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const user = JSON.parse(raw) as User;
    return { ...user, role: normalizeRole(user.role) };
  } catch {
    return null;
  }
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U"
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Topbar() {
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");

  const user        = React.useMemo(() => getCurrentUser(), []);
  const displayName = user?.name ?? "Admin";
  const displayRole = user?.role ? ROLE_LABELS[user.role] : "";
  const initials    = getInitials(displayName);

  const handleSearch = React.useCallback(() => {
    const q = search.trim();
    if (!q) return;
    navigate(`/company?q=${encodeURIComponent(q)}`);
  }, [search, navigate]);

  return (
    <Box
      className="cf-topbar"
      sx={{
        // Fixed height — no layout jumps
  height:        "56px",
        minHeight:     "56px",
        maxHeight:     "56px",
        px:            2.5,
        display:       "flex",
        alignItems:    "center",
        gap:           1.5,
        // Glass
  background:    T.topbarBg,
        backdropFilter:"blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom:  `0.5px solid ${T.border}`,
        boxShadow:     "0 1px 0 rgba(13,17,23,0.04)",
        position:      "sticky",
        top:           0,
        zIndex:        100,
        flexShrink:    0,
      }}
    >
      {/* Search */}
      <Box
      sx={{
          display:      "flex",
          alignItems:   "center",
          gap:          1,
          background:   T.searchBg,
          border:       `0.5px solid ${T.border}`,
          borderRadius: "9px",
          px:           1.5,
          height:       34,
          maxWidth:     460,
          flex:         1,
          cursor:       "text",
          transition:   "border-color 0.15s, box-shadow 0.15s",
          "&:focus-within": {
            borderColor: T.activeColor,
            boxShadow:   "0 0 0 3px rgba(79,70,229,0.10)",
          },
        }}
        onClick={() => document.getElementById("cf-topbar-search")?.focus()}
      >
        <SearchIcon sx={{ fontSize: 16, color: T.textMuted, flexShrink: 0 }} />

        <InputBase
      id="cf-topbar-search"
          sx={{
            flex: 1,
            fontSize: 13,
            color: T.textPrimary,
            "& input": { padding: 0 },
            "& input::placeholder": { color: T.textMuted, opacity: 1 },
          }}
          placeholder="Rechercher une entreprise, un domaine…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
          inputProps={{ "aria-label": "Recherche" }}
        />

        <Box
      sx={{
            background:   T.kbdBg,
            borderRadius: "5px",
            px:           0.7,
            height:       20,
            display:      "flex",
            alignItems:   "center",
            flexShrink:   0,
          }}
        >
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: T.kbdText, lineHeight: 1 }}>
            ⌘K
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1 }} />

      {/* New Discovery CTA */}
      <Button
      variant="contained"
        startIcon={<AddIcon sx={{ fontSize: 16 }} />}
        onClick={() => navigate("/new-discovery")}
        disableElevation ?? sx={{
          background:    T.activeColor,
          color:         "#fff",
          fontWeight:    600,
          fontSize:      13,
          px:            2,
          height:        34,
          borderRadius:  "9px",
          textTransform: "none",
          letterSpacing: 0,
          whiteSpace:    "nowrap",
          flexShrink:    0,
          "&:hover":  { background: "#4338CA" },
          "&:active": { background: "#3730A3", transform: "translateY(1px)" },
        }}
      >
        New Discovery
      </Button>

      {/* Notifications */}
      <Tooltip title="Notifications" arrow>
        <IconButton
      size="small"
          onClick={() => navigate("/notifications")}
          sx={{
            color:        T.textMuted,
            width:        34,
            height:       34,
            borderRadius: "9px",
            border:       `0.5px solid ${T.border}`,
            flexShrink:   0,
            "&:hover": { background: T.searchBg, color: T.textPrimary },
          }}
        >
          <Badge
      badgeContent={3}
            sx={{
              "& .MuiBadge-badge": {
                fontSize:   9,
                fontWeight: 800,
                minWidth:   14,
                height:     14,
                background: T.badgeColor,
                color:      "#fff",
                padding:    "0 3px",
              },
            }}
          >
            <NotificationsNoneIcon sx={{ fontSize: 18 }} />
          </Badge>
        </IconButton>
      </Tooltip>

      {/* User pill */}
      <Tooltip title={displayRole || displayName} placement="bottom" arrow>
        <Stack
      className="cf-topbar-user"
          direction="row"
          alignItems="center"
          spacing={0.8}
          sx={{
            background:   T.userPillBg,
            border:       `0.5px solid ${T.border}`,
            borderRadius: "9px",
            px:           1.2,
            height:       34,
            cursor:       "pointer",
            flexShrink:   0,
            transition:   "background 0.12s, border-color 0.12s",
            "&:hover": {
              background:  "#EEF2FF",
              borderColor: "rgba(79,70,229,0.25)",
            },
          }}
        >
          <Avatar
      sx={{
              width:      24,
              height:     24,
              fontSize:   10,
              fontWeight: 700,
              background: T.avatarBg,
              color:      T.avatarText,
              flexShrink: 0,
            }}
          >
            {initials}
          </Avatar>

          <Typography
      sx={{
              fontSize:     13,
              fontWeight:   600,
              color:        T.textPrimary,
              maxWidth:     120,
              overflow:     "hidden",
              textOverflow: "ellipsis",
              whiteSpace:   "nowrap",
            }}
          >
            {displayName}
          </Typography>

          <ExpandMoreIcon sx={{ fontSize: 14, color: T.textMuted, flexShrink: 0 }} />
        </Stack>
      </Tooltip>
    </Box>
  );
}
