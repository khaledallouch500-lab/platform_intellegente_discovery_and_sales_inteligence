import React, { useState } from "react";
import { Tooltip, Avatar, Box, Divider, IconButton, Stack, Typography, Menu, MenuItem, ListItemIcon, ListItemText } from "@mui/material";
import { NavLink, useNavigate } from "react-router-dom";

import DashboardIcon from "@mui/icons-material/Dashboard";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import HistoryIcon from "@mui/icons-material/History";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import GroupsIcon from "@mui/icons-material/Groups";
import SettingsIcon from "@mui/icons-material/Settings";
import WorkIcon from "@mui/icons-material/Work";
import PersonIcon from "@mui/icons-material/Person";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeart";
import LeaderboardIcon from "@mui/icons-material/Leaderboard";
import BookmarkIcon from "@mui/icons-material/BookmarkBorder";
import TuneIcon from "@mui/icons-material/Tune";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import ExtensionIcon from "@mui/icons-material/Extension";
import SecurityIcon from "@mui/icons-material/Security";

import type { Role, User } from "../types/User";
import { normalizeRole, ROLE_LABELS } from "../types/User";


// - Theme tokens (Deep Navy × Indigo) -
const T = {
  railBg:       "#061229",
  navBg:        "#07142F",
  border:       "rgba(255,255,255,0.10)",
  textPrimary:  "#F8FAFC",
  textMuted:    "#AAB7D0",
  sectionLabel: "#6F7B95",
  activeBg:     "linear-gradient(135deg, #5B35E8 0%, #3B1FB8 100%)",
  activeColor:  "#FFFFFF",
  hoverBg:      "rgba(255,255,255,0.08)",
  logoBg:       "linear-gradient(135deg, #6D5DFB 0%, #8B5CF6 100%)",
  logoText:     "#FFFFFF",
  avatarBg:     "linear-gradient(135deg, #6D5DFB 0%, #8B5CF6 100%)",
  avatarText:   "#FFFFFF",
  badgeBg:      "#5B35E8",
  badgeText:    "#FFFFFF",
};

// - User helpers (single read from localStorage) -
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


type NavItemType = {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles?: Role[];
  badge?: string | number;
};

function canSee(item: NavItemType, role: Role): boolean {
  if (!item.roles || item.roles.length === 0) return true;
  return item.roles.includes(role);
}

// - Nav definitions -
const core: NavItemType[] = [
  { label: "Dashboard",          to: "/dashboard",        icon: <DashboardIcon
      sx={{ fontSize: 17 }} /> },
  { label: "New Discovery",      to: "/new-discovery",    icon: <AutoAwesomeIcon
      sx={{ fontSize: 17 }} /> },
  { label: "Prospects",          to: "/prospects",        icon: <PeopleAltIcon
      sx={{ fontSize: 17 }} /> },
  { label: "Ranking",            to: "/ranking",          icon: <LeaderboardIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN", "MANAGER"] },
  { label: "Watchlist",          to: "/watchlist",        icon: <BookmarkIcon
      sx={{ fontSize: 17 }} /> },
  { label: "Reports",            to: "/reports",          icon: <QueryStatsIcon
      sx={{ fontSize: 17 }} /> },
  { label: "History",            to: "/history",          icon: <HistoryIcon
      sx={{ fontSize: 17 }} /> },
  { label: "Pipeline Monitor",   to: "/pipeline-monitor", icon: <MonitorHeartIcon sx={{ fontSize: 17 }} />, roles: ["ADMIN", "MANAGER"] },
  { label: "Gold Scoring Studio",to: "/scoring-config",   icon: <TuneIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN", "MANAGER"] },
];

const workspace: NavItemType[] = [
  { label: "Tasks",    to: "/tasks",    icon: <TaskAltIcon
      sx={{ fontSize: 17 }} /> },
  { label: "Inbox",    to: "/inbox",    icon: <MailOutlineIcon sx={{ fontSize: 17 }} /> },
  { label: "Team",     to: "/team",     icon: <GroupsIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN", "MANAGER"] },
  { label: "Settings", to: "/settings", icon: <SettingsIcon
      sx={{ fontSize: 17 }} /> },
];

const admin: NavItemType[] = [
  { label: "Jobs",       to: "/admin/jobs",    icon: <WorkIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN"] },
  { label: "Users",      to: "/admin/users",   icon: <PersonIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN"] },
  { label: "Roles / RBAC", to: "/admin/roles", icon: <AdminPanelSettingsIcon sx={{ fontSize: 17 }} />, roles: ["ADMIN"] },
  { label: "Sources",    to: "/admin/sources", icon: <ExtensionIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN"] },
  { label: "Audit Logs", to: "/admin/audit",   icon: <SecurityIcon
      sx={{ fontSize: 17 }} />, roles: ["ADMIN"] },
];

// - NavItem -
function NavItem({ item }: { item: NavItemType }) {
  return (
    <NavLink to={item.to} style={{ textDecoration: "none" }}>
      {({ isActive }: { isActive: boolean }) => (
        <Box
      sx={{
            display:        "flex",
            alignItems:     "center",
            gap:            1.2,
            px:             1.4,
            py:             0.75,
            borderRadius:   "9px",
            mb:             0.25,
            cursor:         "pointer",
            transition:     "background 0.12s, color 0.12s",
            background:     isActive ? T.activeBg  : "transparent",
            color:          isActive ? T.activeColor : T.textMuted,
            // Active: left border indicator
  borderLeft:     isActive ? `2.5px solid ${T.activeColor}` : "2.5px solid transparent",
            "&:hover": {
              background: isActive ? T.activeBg : T.hoverBg,
              color:      isActive ? T.activeColor : T.textPrimary,
            },
          }}
        >
          {/* Icon */}
          <Box sx={{ display: "flex", color: "inherit", flexShrink: 0 }}>
            {item.icon}
          </Box>

          {/* Label */}
          <Typography
      sx={{
              fontSize:   13,
              fontWeight: isActive ? 600 : 500,
              flex:       1,
              color:      "inherit",
              lineHeight: 1,
              letterSpacing: 0,
            }}
          >
            {item.label}
          </Typography>

          {/* Badge */}
          {item.badge && (
            <Box
      sx={{
                background: isActive ? T.activeColor : T.badgeBg,
                color:      T.badgeText,
                borderRadius: 999,
                px:         0.7,
                py:         0.1,
                fontSize:   10,
                fontWeight: 700,
                minWidth:   18,
                textAlign:  "center",
              }}
            >
              {item.badge}
            </Box>
          )}
        </Box>
      )}
    </NavLink>
  );
}

// - Section label -
function SectionLabel({ label }: { label: string }) {
  return (
    <Typography
      sx={{
        fontSize:      10,
        fontWeight:    700,
        color:         T.sectionLabel,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        px:            1.4,
        pt:            1.5,
        pb:            0.5,
      }}
    >
      {label}
    </Typography>
  );
}

// - Rail icon (collapsed sidebar with Tooltip) -
function RailIcon({ item, role }: { item: NavItemType; role: Role }) {
  if (!canSee(item, role)) return null;
  return (
    <Tooltip title={item.label} placement="right" arrow>
      <NavLink to={item.to} style={{ textDecoration: "none" }}>
        {({ isActive }: { isActive: boolean }) => (
          <Box
      sx={{
              width:        36,
              height:       36,
              borderRadius: "10px",
              display:      "flex",
              alignItems:   "center",
              justifyContent: "center",
              color:        isActive ? T.activeColor : T.textMuted,
              background:   isActive ? T.activeBg   : "transparent",
              cursor:       "pointer",
              transition:   "background 0.12s, color 0.12s",
              "&:hover": {
                background: T.activeBg,
                color:      T.activeColor,
              },
            }}
          >
            {item.icon}
          </Box>
        )}
      </NavLink>
    </Tooltip>
  );
}

// - Main component -
export default function Sidebar() {
  const navigate = useNavigate();
  const [userMenuAnchor, setUserMenuAnchor] = useState<HTMLElement | null>(null);
  const userMenuOpen = Boolean(userMenuAnchor);

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setUserMenuAnchor(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setUserMenuAnchor(null);
  };

  const handleLogout = () => {
    handleCloseUserMenu();

    [
      "access_token",
      "token",
      "authToken",
      "refresh_token",
      "user",
      "role",
      "currentUser",
    ].forEach((key) => localStorage.removeItem(key));

    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  // Single read - role and user derived once
  const user = getCurrentUser();
  const role = normalizeRole(user?.role ?? localStorage.getItem("role"));

  const visibleCore      = core.filter((i)      => canSee(i, role));
  const visibleWorkspace = workspace.filter((i) => canSee(i, role));
  const visibleAdmin     = admin.filter((i)     => canSee(i, role));

  // All nav items flattened for the icon rail (de-duplicated by `to`)
const allItems: NavItemType[] = [
    ...core,
    ...workspace,
    ...admin,
  ].filter((item, idx, arr) => arr.findIndex((x) => x.to === item.to) === idx);

  const displayName = user?.name || "User";
  const displayRole = ROLE_LABELS[role];
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <Box className="cf-sidebar-fixed-shell" sx={{ display: "flex", height: "100vh", flexShrink: 0 }}>

      {/* - Icon Rail (56px) - */}
      <Box
      className="cf-sidebar-rail"
        sx={{
          width:        56,
          height:       "100vh",
          minHeight:    "100vh",
          background:   "#F8FAFC",
          borderRight:  "1px solid rgba(255,255,255,0.10)",
          display:      "flex",
          flexDirection:"column",
          alignItems:   "center",
          py:           2,
          gap:          0.5,
          flexShrink:   0,
        }}
      >
        {/* Logo mark */}
        <Box
      sx={{
            width:        34,
            height:       34,
            borderRadius: "10px",
            background:   T.logoBg,
            display:      "flex",
            alignItems:   "center",
            justifyContent: "center",
            mb:           1.5,
            flexShrink:   0,
          }}
        >
          <Typography sx={{ color: T.logoText, fontWeight: 800, fontSize: 15 }}>C</Typography>
        </Box>

        {/* Rail icons - tooltip on hover */}
        {allItems.map((item) => (
          <RailIcon key={item.to} item={item} role={role} />
        ))}

        <Box sx={{ flex: 1 }} />

        {/* Avatar in rail */}
        <Tooltip title={displayName} placement="right" arrow>
          <Avatar
      sx={{
              width:      32,
              height:     32,
              fontSize:   12,
              fontWeight: 700,
              background: T.avatarBg,
              color:      T.avatarText,
              cursor:     "pointer",
            }}
          >
            {initials}
          </Avatar>
        </Tooltip>
      </Box>

      {/* - Full Sidebar (220px) - */}
      <Box
      className="cf-sidebar-main"
        sx={{
          width:        220,
          height:       "100vh",
          minHeight:    "100vh",
          background:   "#FFFFFF",
          borderRight:  "1px solid rgba(255,255,255,0.10)",
          display:      "flex",
          flexDirection:"column",
          py:           1.5,
          px:           1,
          overflowY:    "auto",
          flexShrink:   0,
          // Subtle box shadow on right edge
  boxShadow:    "8px 0 28px rgba(15, 23, 42, 0.06)",
        }}
      >
        {/* Brand header */}
        <Stack
      direction="row"
          alignItems="center"
          spacing={1.2}
          sx={{ px: 1.4, mb: 2, mt: 0.5 }}
        >
          <Box
      sx={{
              width:        28,
              height:       28,
              borderRadius: "8px",
              background:   T.logoBg,
              display:      "flex",
              alignItems:   "center",
              justifyContent: "center",
              flexShrink:   0,
            }}
          >
            <Typography sx={{ color: T.logoText, fontWeight: 800, fontSize: 13 }}>C</Typography>
          </Box>
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: T.textPrimary, lineHeight: 1.2 }}>
              Confoline
            </Typography>
            <Typography sx={{ fontSize: 10, color: T.textMuted, fontWeight: 500 }}>
              B2B Intelligence
            </Typography>
          </Box>
        </Stack>

        {/* - Core - */}
        <SectionLabel label="Core" />
        {visibleCore.map((item) => (
          <NavItem key={item.to} item={item} />
        ))}

        {/* - Workspace - */}
        <Divider sx={{ my: 1.5, borderColor: T.border }} />
        <SectionLabel label="Workspace" />
        {visibleWorkspace.map((item) => (
          <NavItem key={item.to} item={item} />
        ))}

        {/* - Admin - */}
        {visibleAdmin.length > 0 && (
          <>
            <Divider sx={{ my: 1.5, borderColor: T.border }} />
            <SectionLabel label="Admin" />
            {visibleAdmin.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
          </>
        )}

        {/* - User footer - */}
        <Box sx={{ mt: "auto", pt: 2 }}>
          <Divider sx={{ mb: 1.5, borderColor: T.border }} />
          <Stack
      direction="row"
            alignItems="center"
            spacing={1.2}
            sx={{
              px:           1.2,
              py:           0.8,
              borderRadius: "10px",
              "&:hover":    { background: T.hoverBg },
              cursor:       "pointer",
              transition:   "background 0.12s",
            }}
          >
            <Avatar
      sx={{
                width:      30,
                height:     30,
                fontSize:   11,
                fontWeight: 700,
                background: T.avatarBg,
                color:      T.avatarText,
                flexShrink: 0,
              }}
            >
              {initials}
            </Avatar>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: T.textPrimary }} noWrap>
                {displayName}
              </Typography>
              <Typography sx={{ fontSize: 11, color: T.textMuted }}>
                {displayRole}
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={handleOpenUserMenu}
              aria-controls={userMenuOpen ? "sidebar-user-menu" : undefined}
              aria-haspopup="true"
              aria-expanded={userMenuOpen ? "true" : undefined}
              sx={{ color: T.textMuted, "&:hover": { color: T.textPrimary } }}
            >
              <MoreHorizIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Stack>

          <Menu
            id="sidebar-user-menu"
            anchorEl={userMenuAnchor}
            open={userMenuOpen}
            onClose={handleCloseUserMenu}
            anchorOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            PaperProps={{
              sx: {
                mt: -1,
                minWidth: 170,
                borderRadius: "14px",
                backgroundColor: "#160f35",
                color: "#fff",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 18px 45px rgba(0,0,0,0.35)",
              },
            }}
          >
            <MenuItem
              onClick={handleLogout}
              sx={{
                gap: 1,
                fontWeight: 800,
                color: "#fff",
                "&:hover": {
                  backgroundColor: "rgba(239,68,68,0.18)",
                  color: "#fecaca",
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 32, color: "inherit" }}>
                <LogoutRoundedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Logout" />
            </MenuItem>
          </Menu>
        </Box>
      </Box>
    </Box>
  );
}