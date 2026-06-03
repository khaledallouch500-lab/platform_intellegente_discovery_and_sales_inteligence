import React from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
  LinearProgress,
  Button,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Avatar,
  Alert,
} from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import TuneIcon from "@mui/icons-material/Tune";
import VisibilityIcon from "@mui/icons-material/Visibility";
import LockIcon from "@mui/icons-material/Lock";

const roleCards = [
  {
    name: "ADMIN",
    title: "Administrateur",
    subtitle: "Supervision globale",
    color: "#5B35E8",
    bg: "linear-gradient(135deg, #5B35E8 0%, #7C3AED 100%)",
    icon: <ShieldOutlinedIcon />,
    description:
      "Responsable de la configuration globale, de la gestion des utilisateurs, des rôles, des sources, des pipelines et des journaux système.",
    coverage: 100,
    permissions: [
      "Gérer les utilisateurs",
      "Gérer les rôles et permissions RBAC",
      "Configurer les sources de collecte",
      "Superviser les jobs et pipelines",
      "Consulter les journaux système",
    ],
  },
  {
    name: "MANAGER",
    title: "Manager Commercial",
    subtitle: "Pilotage commercial",
    color: "#0EA5E9",
    bg: "linear-gradient(135deg, #0284C7 0%, #38BDF8 100%)",
    icon: <ManageAccountsIcon />,
    description:
      "Supervise l’activité commerciale, suit les consultants, analyse les résultats et ajuste les règles de scoring selon les priorités de Confoline.",
    coverage: 75,
    permissions: [
      "Consulter les tableaux de bord",
      "Lancer une discovery",
      "Consulter les rapports",
      "Suivre l’activité des consultants",
      "Ajuster les scores de prospection",
    ],
  },
  {
    name: "CONSULTANT",
    title: "Consultant",
    subtitle: "Utilisation opérationnelle",
    color: "#10B981",
    bg: "linear-gradient(135deg, #059669 0%, #34D399 100%)",
    icon: <PeopleAltIcon />,
    description:
      "Utilise la plateforme pour lancer des discoveries, consulter les prospects, lire les rapports et contacter les représentants qualifiés.",
    coverage: 55,
    permissions: [
      "Lancer une discovery",
      "Consulter ses discoveries",
      "Consulter les prospects",
      "Consulter les rapports entreprise",
      "Contacter les représentants",
      "Exporter les rapports",
    ],
  },
];

const matrix = [
  { feature: "Dashboard", admin: true, manager: true, consultant: true },
  { feature: "New Discovery", admin: true, manager: true, consultant: true },
  { feature: "Prospects & Reports", admin: true, manager: true, consultant: true },
  { feature: "History", admin: true, manager: true, consultant: true },
  { feature: "Team supervision", admin: false, manager: true, consultant: false },
  { feature: "Gold Scoring Studio", admin: false, manager: true, consultant: false },
  { feature: "Users management", admin: true, manager: false, consultant: false },
  { feature: "Sources configuration", admin: true, manager: false, consultant: false },
  { feature: "Jobs / Pipeline logs", admin: true, manager: false, consultant: false },
  { feature: "Audit logs", admin: true, manager: false, consultant: false },
];

type AssignableRole = "ADMIN" | "MANAGER" | "CONSULTANT";

const initialUsers: Array<{
  id: string;
  name: string;
  email: string;
  role: AssignableRole;
  status: "ACTIVE" | "PENDING";
}> = [
  { id: "u1", name: "Khaled Admin", email: "admin@b2b.io", role: "ADMIN", status: "ACTIVE" },
  { id: "u2", name: "Sarra Manager", email: "manager@b2b.io", role: "MANAGER", status: "ACTIVE" },
  { id: "u3", name: "Yassine Consultant", email: "consultant@b2b.io", role: "CONSULTANT", status: "ACTIVE" },
  { id: "u4", name: "Nouveau membre", email: "new.user@b2b.io", role: "CONSULTANT", status: "PENDING" },
];

function roleColor(role: AssignableRole) {
  if (role === "ADMIN") return "#5B35E8";
  if (role === "MANAGER") return "#0284C7";
  return "#059669";
}

function roleDescription(role: AssignableRole) {
  if (role === "ADMIN") return "Accès complet : utilisateurs, rôles, sources, jobs, audit et configuration.";
  if (role === "MANAGER") return "Accès commercial : ?quipe, scoring, prospects, rapports et supervision.";
  return "Accès opérationnel : discoveries, prospects, rapports, historique et contact.";
}


function AccessDot({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <CheckCircleIcon sx={{ color: "#10B981", fontSize: 20 }} />
  ) : (
    <LockIcon sx={{ color: "#CBD5E1", fontSize: 19 }} />
  );
}

export default function AdminRoles() {
  const [users, setUsers] = React.useState(initialUsers);
  const [saved, setSaved] = React.useState(false);

  const updateRole = (userId: string, role: AssignableRole) => {
    setUsers((current) =>
      current.map((user) => (user.id === userId ? { ...user, role } : user))
    );
    setSaved(false);
  };

  const saveAssignments = () => {
    setSaved(true);
  };

  return (
    <Box sx={{ pb: 6 }}>
      {/* Hero */}
      <Card
      elevation={0}
        sx={{
          mb: 3,
          borderRadius: "28px",
          overflow: "hidden",
          border: "1px solid rgba(91,53,232,0.12)",
          background:
            "radial-gradient(circle at top left, rgba(91,53,232,0.18), transparent 32%), linear-gradient(135deg, #F8FAFF 0%, #FFFFFF 55%, #F6F3FF 100%)",
          boxShadow: "0 24px 70px rgba(15,23,42,0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 3, md: 4 } }}>
          <Stack
      direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
      sx={{
                  width: 58,
                  height: 58,
                  borderRadius: "18px",
                  display: "grid",
                  placeItems: "center",
                  background: "linear-gradient(135deg, #5B35E8, #7C3AED)",
                  color: "#fff",
                  boxShadow: "0 18px 38px rgba(91,53,232,0.28)",
                }}
              >
                <AdminPanelSettingsIcon sx={{ fontSize: 32 }} />
              </Box>

              <Box>
                <Typography
      sx={{
                    fontSize: { xs: 28, md: 38 },
                    fontWeight: 950,
                    letterSpacing: "-0.04em",
                    color: "#0F172A",
                    lineHeight: 1.05,
                  }}
                >
                  Roles / RBAC
                </Typography>
                <Typography sx={{ color: "#64748B", fontSize: 15, mt: 0.8, maxWidth: 760 }}>
                  Attribution des rôles et contrôle des accès selon les acteurs définis dans le chapitre de conception :
                  Administrateur, Manager Commercial et Consultant.
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label="3 rôles" sx={{ fontWeight: 900, bgcolor: "#EEF2FF", color: "#4338CA" }} />
              <Chip label="RBAC actif" sx={{ fontWeight: 900, bgcolor: "#ECFDF5", color: "#047857" }} />
              <Chip label="Lecture actuelle" sx={{ fontWeight: 900, bgcolor: "#FFF7ED", color: "#C2410C" }} />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Role cards */}
      <Box
      sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "repeat(3, minmax(0, 1fr))" },
          gap: 2.5,
          mb: 3,
        }}
      >
        {roleCards.map((role) => (
          <Card
      key={role.name}
            elevation={0}
            sx={{
              borderRadius: "28px",
              border: "1px solid rgba(148,163,184,0.22)",
              overflow: "hidden",
              boxShadow: "0 20px 60px rgba(15,23,42,0.08)",
              transition: "transform 0.18s ease, box-shadow 0.18s ease",
              "&:hover": {
                transform: "translateY(-4px)",
                boxShadow: "0 28px 80px rgba(15,23,42,0.13)",
              },
            }}
          >
            <Box sx={{ height: 8, background: role.bg }} />

            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1.6} alignItems="center" sx={{ mb: 2 }}>
                <Box
      sx={{
                    width: 50,
                    height: 50,
                    borderRadius: "16px",
                    display: "grid",
                    placeItems: "center",
                    color: "#fff",
                    background: role.bg,
                    boxShadow: `0 14px 28px ${role.color}33`,
                    "& svg": { fontSize: 28 },
                  }}
                >
                  {role.icon}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 950, color: "#0F172A", fontSize: 20 }}>
                    {role.title}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
      size="small"
                      label={role.name}
                      sx={{
                        height: 22,
                        fontSize: 11,
                        fontWeight: 950,
                        bgcolor: `${role.color}18`,
                        color: role.color,
                      }}
                    />
                    <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 700 }}>
                      {role.subtitle}
                    </Typography>
                  </Stack>
                </Box>
              </Stack>

              <Typography sx={{ color: "#475569", fontSize: 14, lineHeight: 1.75, minHeight: 96 }}>
                {role.description}
              </Typography>

              <Box sx={{ mt: 2.2, mb: 2 }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.8 }}>
                  <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 900 }}>
                    Couverture fonctionnelle
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: role.color, fontWeight: 950 }}>
                    {role.coverage}%
                  </Typography>
                </Stack>
                <LinearProgress
      variant="determinate"
                  value={role.coverage}
                  sx={{
                    height: 8,
                    borderRadius: 999,
                    bgcolor: "#EEF2F7",
                    "& .MuiLinearProgress-bar": {
                      borderRadius: 999,
                      background: role.bg,
                    },
                  }}
                />
              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography sx={{ fontWeight: 950, color: "#0F172A", mb: 1.2 }}>
                Permissions principales
              </Typography>

              <Stack spacing={1}>
                {role.permissions.map((permission) => (
                  <Stack key={permission} direction="row" spacing={1} alignItems="center">
                    <CheckCircleIcon sx={{ fontSize: 18, color: role.color }} />
                    <Typography sx={{ fontSize: 13.5, color: "#475569", fontWeight: 650 }}>
                      {permission}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Role assignment */}
      <Card
      elevation={0}
        sx={{
          mb: 3,
          borderRadius: "28px",
          border: "1px solid rgba(148,163,184,0.22)",
          boxShadow: "0 22px 70px rgba(15,23,42,0.08)",
          overflow: "hidden",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
          <Stack
      direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography sx={{ fontSize: 24, fontWeight: 950, color: "#0F172A" }}>
                Attribution des rôles aux utilisateurs
              </Typography>
              <Typography sx={{ fontSize: 14, color: "#64748B", mt: 0.5 }}>
                L’administrateur sélectionne un utilisateur, choisit son rôle, puis applique les accès correspondants.
              </Typography>
            </Box>

            <Button
      variant="contained"
              onClick={saveAssignments}
              sx={{
                borderRadius: "14px",
                px: 3,
                py: 1.2,
                fontWeight: 900,
                background: "linear-gradient(135deg, #5B35E8, #7C3AED)",
                boxShadow: "0 16px 36px rgba(91,53,232,0.24)",
              }}
            >
              Sauvegarder les attributions
            </Button>
          </Stack>

          {saved && (
            <Alert severity="success" sx={{ mb: 2, borderRadius: 3 }}>
              Les rôles ont ?t? attribués dans cette simulation frontend. Connexion API possible dans la phase suivante.
            </Alert>
          )}

          <Stack spacing={1.4}>
            {users.map((user) => (
              <Box
      key={user.id}
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "minmax(260px, 1.2fr) minmax(220px, 1fr) minmax(280px, 1.3fr)" },
                  gap: 2,
                  alignItems: "center",
                  p: 2,
                  borderRadius: "20px",
                  border: "1px solid #E2E8F0",
                  background: "#FFFFFF",
                  boxShadow: "0 10px 30px rgba(15,23,42,0.04)",
                }}
              >
                <Stack direction="row" spacing={1.4} alignItems="center">
                  <Avatar
      sx={{
                      width: 46,
                      height: 46,
                      fontWeight: 950,
                      bgcolor: `${roleColor(user.role)}22`,
                      color: roleColor(user.role),
                    }}
                  >
                    {user.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </Avatar>

                  <Box>
                    <Typography sx={{ fontWeight: 950, color: "#0F172A" }}>
                      {user.name}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: "#64748B" }}>
                      {user.email}
                    </Typography>
                  </Box>
                </Stack>

                <FormControl fullWidth size="small">
                  <InputLabel>Rôle attribué</InputLabel>
                  <Select
      label="Rôle attribué"
                    value={user.role}
                    onChange={(event) =>
                      updateRole(user.id, event.target.value as AssignableRole)
                    }
                    sx={{
                      borderRadius: "14px",
                      fontWeight: 800,
                      "& .MuiSelect-select": {
                        color: roleColor(user.role),
                      },
                    }}
                  >
                    <MenuItem value="ADMIN">Administrateur</MenuItem>
                    <MenuItem value="MANAGER">Manager Commercial</MenuItem>
                    <MenuItem value="CONSULTANT">Consultant</MenuItem>
                  </Select>
                </FormControl>

                <Box
      sx={{
                    p: 1.4,
                    borderRadius: "16px",
                    bgcolor: `${roleColor(user.role)}0F`,
                    border: `1px solid ${roleColor(user.role)}22`,
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                    <Chip
      size="small"
                      label={user.role}
                      sx={{
                        fontWeight: 950,
                        bgcolor: `${roleColor(user.role)}18`,
                        color: roleColor(user.role),
                      }}
                    />
                    <Chip
      size="small"
                      label={user.status}
                      sx={{
                        fontWeight: 850,
                        bgcolor: user.status === "ACTIVE" ? "#ECFDF5" : "#FFF7ED",
                        color: user.status === "ACTIVE" ? "#047857" : "#C2410C",
                      }}
                    />
                  </Stack>
                  <Typography sx={{ fontSize: 12.5, color: "#475569", lineHeight: 1.55 }}>
                    {roleDescription(user.role)}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Access matrix */}
      <Card
      elevation={0}
        sx={{
          borderRadius: "28px",
          border: "1px solid rgba(148,163,184,0.22)",
          boxShadow: "0 22px 70px rgba(15,23,42,0.08)",
          overflow: "hidden",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
          <Stack direction="row" alignItems="center" spacing={1.2} sx={{ mb: 2 }}>
            <TuneIcon sx={{ color: "#5B35E8" }} />
            <Box>
              <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0F172A" }}>
                Matrice d’accès fonctionnelle
              </Typography>
              <Typography sx={{ fontSize: 13, color: "#64748B" }}>
                Visualisation rapide des fonctionnalités disponibles par rôle.
              </Typography>
            </Box>
          </Stack>

          <Box
      sx={{
              border: "1px solid #E2E8F0",
              borderRadius: "18px",
              overflow: "hidden",
            }}
          >
            <Box
      sx={{
                display: "grid",
                gridTemplateColumns: "minmax(220px, 1fr) repeat(3, 150px)",
                bgcolor: "#F8FAFC",
                borderBottom: "1px solid #E2E8F0",
                minWidth: 720,
              }}
            >
              {["Fonctionnalité", "Admin", "Manager", "Consultant"].map((h) => (
                <Typography
      key={h}
                  sx={{
                    p: 1.6,
                    fontSize: 12,
                    fontWeight: 950,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  {h}
                </Typography>
              ))}
            </Box>

            <Box sx={{ overflowX: "auto" }}>
              {matrix.map((row, index) => (
                <Box
      key={row.feature}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "minmax(220px, 1fr) repeat(3, 150px)",
                    minWidth: 720,
                    borderBottom: index === matrix.length - 1 ? "none" : "1px solid #EEF2F7",
                    bgcolor: index % 2 === 0 ? "#FFFFFF" : "#FBFCFF",
                  }}
                >
                  <Typography sx={{ p: 1.5, fontSize: 14, color: "#0F172A", fontWeight: 800 }}>
                    {row.feature}
                  </Typography>

                  <Box sx={{ p: 1.5, display: "flex", justifyContent: "center" }}>
                    <AccessDot enabled={row.admin} />
                  </Box>
                  <Box sx={{ p: 1.5, display: "flex", justifyContent: "center" }}>
                    <AccessDot enabled={row.manager} />
                  </Box>
                  <Box sx={{ p: 1.5, display: "flex", justifyContent: "center" }}>
                    <AccessDot enabled={row.consultant} />
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
            <VisibilityIcon sx={{ color: "#64748B", fontSize: 18 }} />
            <Typography sx={{ color: "#64748B", fontSize: 13 }}>
              Cette page présente la configuration RBAC actuelle. La modification dynamique des rôles peut être connectée à l’API dans une phase ultérieure.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
