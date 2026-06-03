import React from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  IconButton,
  InputBase,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";

type StoredUser = {
  name?: string;
  email?: string;
  role?: string;
};

function getStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U"
  );
}

export default function Topbar() {
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");

  const user = React.useMemo(() => getStoredUser(), []);
  const displayName = user?.name ?? "Admin";
  const displayRole = user?.role ?? localStorage.getItem("role") ?? "USER";

  const submitSearch = () => {
    const q = search.trim();
    if (!q) return;
    navigate(`/company?name=${encodeURIComponent(q)}`);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <Box
      sx={{
        height: 56,
        minHeight: 56,
        px: 2.5,
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid #E5E7EB",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          background: "#F8FAFC",
          border: "1px solid #E5E7EB",
          borderRadius: 3,
          px: 1.5,
          height: 36,
          maxWidth: 460,
          flex: 1,
        }}
      >
        <SearchIcon sx={{ fontSize: 18, color: "#94A3B8" }} />
        <InputBase
          placeholder="Search company or prospect..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitSearch();
          }}
          sx={{ flex: 1, fontSize: 13 }}
        />
      </Box>

      <Button
        variant="contained"
        size="small"
        startIcon={<AddIcon />}
        onClick={() => navigate("/new-discovery")}
        sx={{
          borderRadius: 3,
          textTransform: "none",
          fontWeight: 800,
          background: "linear-gradient(135deg, #6254E8, #7C3AED)",
        }}
      >
        New Discovery
      </Button>

      <Tooltip title="Notifications">
        <IconButton onClick={() => navigate("/inbox")}>
          <Badge badgeContent={0} color="error">
            <NotificationsNoneIcon />
          </Badge>
        </IconButton>
      </Tooltip>

      <Stack direction="row" spacing={1} alignItems="center">
        <Avatar sx={{ width: 34, height: 34, bgcolor: "#EEF2FF", color: "#4F46E5", fontWeight: 900 }}>
          {initials(displayName)}
        </Avatar>

        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <Typography sx={{ fontSize: 13, fontWeight: 900, color: "#0F172A", lineHeight: 1.1 }}>
            {displayName}
          </Typography>
          <Typography sx={{ fontSize: 11, color: "#64748B", lineHeight: 1.1 }}>
            {displayRole}
          </Typography>
        </Box>
      </Stack>

      <Tooltip title="Logout">
        <IconButton onClick={logout} size="small">
          <LogoutIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
