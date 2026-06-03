import React from "react";
import { Box, Typography, Stack, Divider } from "@mui/material";
import { NavLink } from "react-router-dom";

import DashboardIcon from "@mui/icons-material/Dashboard";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import HistoryIcon from "@mui/icons-material/History";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import GroupsIcon from "@mui/icons-material/Groups";
import SettingsIcon from "@mui/icons-material/Settings";
import WorkIcon from "@mui/icons-material/Work";
import PersonIcon from "@mui/icons-material/Person";
import SourceIcon from "@mui/icons-material/Source";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import SecurityIcon from "@mui/icons-material/Security";
import TuneIcon from "@mui/icons-material/Tune";

const navItems = [
  { label: "Dashboard", to: "/dashboard", icon: <DashboardIcon /> },
  { label: "New Discovery", to: "/new-discovery", icon: <AutoAwesomeIcon /> },
  { label: "Prospects", to: "/prospects", icon: <PeopleAltIcon /> },
  { label: "Reports", to: "/reports", icon: <QueryStatsIcon /> },
  { label: "History", to: "/history", icon: <HistoryIcon /> },
  { label: "Team", to: "/team", icon: <GroupsIcon /> },
  { label: "Gold Scoring Studio", to: "/scoring-config", icon: <TuneIcon /> },
];

const adminItems = [
  { label: "Jobs", to: "/admin/jobs", icon: <WorkIcon /> },
  { label: "Users", to: "/admin/users", icon: <PersonIcon /> },
  { label: "Roles / RBAC", to: "/admin/roles", icon: <SecurityIcon /> },
  { label: "Sources", to: "/admin/sources", icon: <SourceIcon /> },
  { label: "Audit Logs", to: "/admin/audit", icon: <FactCheckIcon /> },
  { label: "Settings", to: "/settings", icon: <SettingsIcon /> },
];

function SidebarLink({ item }: { item: { label: string; to: string; icon: React.ReactNode } }) {
  return (
    <NavLink to={item.to} style={{ textDecoration: "none" }}>
      {({ isActive }) => (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.2,
            px: 1.5,
            py: 1,
            borderRadius: 2,
            color: isActive ? "#FFFFFF" : "#CBD5E1",
            background: isActive ? "linear-gradient(135deg, #6254E8, #7C3AED)" : "transparent",
            "&:hover": {
              background: isActive ? "linear-gradient(135deg, #6254E8, #7C3AED)" : "rgba(255,255,255,0.08)",
              color: "#FFFFFF",
            },
          }}
        >
          <Box sx={{ display: "flex", "& svg": { fontSize: 18 } }}>{item.icon}</Box>
          <Typography sx={{ fontSize: 13, fontWeight: 800 }}>{item.label}</Typography>
        </Box>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  return (
    <Box
      sx={{
        width: 260,
        minHeight: "100vh",
        flexShrink: 0,
        background: "linear-gradient(180deg, #061229 0%, #0B1635 100%)",
        borderRight: "1px solid rgba(255,255,255,0.08)",
        color: "#fff",
        p: 2,
        position: "sticky",
        top: 0,
      }}
    >
      <Box sx={{ mb: 2.5 }}>
        <Typography sx={{ fontSize: 20, fontWeight: 950, letterSpacing: "-0.04em" }}>
          Confoline
        </Typography>
        <Typography sx={{ fontSize: 12, color: "#94A3B8", mt: 0.4 }}>
          Sales Intelligence
        </Typography>
      </Box>

      <Stack spacing={0.5}>
        {navItems.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
      </Stack>

      <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.10)" }} />

      <Typography sx={{ fontSize: 10, fontWeight: 900, color: "#64748B", textTransform: "uppercase", mb: 1 }}>
        Administration
      </Typography>

      <Stack spacing={0.5}>
        {adminItems.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
      </Stack>
    </Box>
  );
}
