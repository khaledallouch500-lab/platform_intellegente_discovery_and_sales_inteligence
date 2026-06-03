import React, { useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import PersonSearchIcon from "@mui/icons-material/PersonSearch";

type UserRole = "ADMIN" | "MANAGER" | "CONSULTANT";
type UserStatus = "ACTIVE" | "INVITED" | "SUSPENDED";

type PlatformUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastActive: string;
  scope: string;
};

const roleMeta: Record<UserRole, { label: string; color: string; bg: string }> = {
  ADMIN: { label: "Administrateur", color: "#5B35E8", bg: "#EEF2FF" },
  MANAGER: { label: "Manager Commercial", color: "#0284C7", bg: "#E0F2FE" },
  CONSULTANT: { label: "Consultant", color: "#059669", bg: "#ECFDF5" },
};

const statusMeta: Record<UserStatus, { label: string; color: "success" | "warning" | "default" | "error" }> = {
  ACTIVE: { label: "Actif", color: "success" },
  INVITED: { label: "Invité", color: "warning" },
  SUSPENDED: { label: "Suspendu", color: "error" },
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function AdminUsers() {
  const [users, setUsers] = useState<PlatformUser[]>([
    {
      id: "u1",
      name: "Admin B2B",
      email: "admin@b2b.io",
      role: "ADMIN",
      status: "ACTIVE",
      lastActive: "Aujourd’hui, 09:10",
      scope: "Administration globale, utilisateurs, sources, audit et configuration.",
    },
    {
      id: "u2",
      name: "Sarra Manager",
      email: "manager@b2b.io",
      role: "MANAGER",
      status: "ACTIVE",
      lastActive: "Aujourd’hui, 08:42",
      scope: "Supervision commerciale, scoring, équipe et rapports.",
    },
    {
      id: "u3",
      name: "Yassine Consultant",
      email: "consultant@b2b.io",
      role: "CONSULTANT",
      status: "ACTIVE",
      lastActive: "Hier, 17:20",
      scope: "Discovery, prospects, rapports, historique et contact.",
    },
    {
      id: "u4",
      name: "Nouveau membre",
      email: "invite@b2b.io",
      role: "CONSULTANT",
      status: "INVITED",
      lastActive: "—",
      scope: "Invitation envoyée, compte en attente d’activation.",
    },
  ]);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("CONSULTANT");

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "ACTIVE").length;
    const invited = users.filter((u) => u.status === "INVITED").length;
    const suspended = users.filter((u) => u.status === "SUSPENDED").length;
    const admins = users.filter((u) => u.role === "ADMIN").length;
    const managers = users.filter((u) => u.role === "MANAGER").length;
    const consultants = users.filter((u) => u.role === "CONSULTANT").length;

    return { total, active, invited, suspended, admins, managers, consultants };
  }, [users]);

  const openCreate = () => {
    setEditId(null);
    setName("");
    setEmail("");
    setRole("CONSULTANT");
    setOpen(true);
  };

  const openEdit = (user: PlatformUser) => {
    setEditId(user.id);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setOpen(true);
  };

  const save = () => {
    if (name.trim().length < 2 || !email.includes("@")) {
      return;
    }

    if (editId) {
      setUsers((current) =>
        current.map((u) =>
          u.id === editId
            ? {
                ...u,
                name: name.trim(),
                email: email.trim(),
                role,
                scope:
                  role === "ADMIN"
                    ? "Administration globale, utilisateurs, sources, audit et configuration."
                    : role === "MANAGER"
                      ? "Supervision commerciale, scoring, équipe et rapports."
                      : "Discovery, prospects, rapports, historique et contact.",
              }
            : u
        )
      );
    } else {
      setUsers((current) => [
        {
          id: "u" + Date.now(),
          name: name.trim(),
          email: email.trim(),
          role,
          status: "INVITED",
          lastActive: "—",
          scope:
            role === "ADMIN"
              ? "Administration globale, utilisateurs, sources, audit et configuration."
              : role === "MANAGER"
                ? "Supervision commerciale, scoring, équipe et rapports."
                : "Discovery, prospects, rapports, historique et contact.",
        },
        ...current,
      ]);
    }

    setOpen(false);
  };

  const toggleSuspend = (id: string) => {
    setUsers((current) =>
      current.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED" }
          : u
      )
    );
  };

  const remove = (id: string) => {
    setUsers((current) => current.filter((u) => u.id !== id));
  };

  return (
    <Box sx={{ pb: 5 }}>
      <Card
      elevation={0}
        sx={{
          mb: 2.5,
          borderRadius: 5,
          overflow: "hidden",
          border: "1px solid rgba(91,53,232,0.14)",
          background:
            "radial-gradient(circle at top left, rgba(91,53,232,0.16), transparent 34%), linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 55%, #F4F1FF 100%)",
          boxShadow: "0 24px 70px rgba(15,23,42,0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack
      direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
      sx={{
                  width: 58,
                  height: 58,
                  borderRadius: 4,
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  background: "linear-gradient(135deg, #5B35E8, #7C3AED)",
                  boxShadow: "0 18px 38px rgba(91,53,232,0.26)",
                }}
              >
                <AdminPanelSettingsIcon sx={{ fontSize: 32 }} />
              </Box>

              <Box>
                <Typography sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 950, color: "#0F172A", letterSpacing: "-0.04em" }}>
                  Gestion des utilisateurs
                </Typography>
                <Typography sx={{ color: "#64748B", maxWidth: 780, mt: 0.7 }}>
                  Interface d’administration permettant de créer, modifier, suspendre ou supprimer les comptes ?? et d’attribuer les rôles ADMIN, MANAGER et CONSULTANT.
                </Typography>
              </Box>
            </Stack>

            <Button
      variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreate}
              sx={{
                borderRadius: 3,
                px: 2.5,
                py: 1.1,
                fontWeight: 900,
                background: "linear-gradient(135deg, #5B35E8, #7C3AED)",
                boxShadow: "0 16px 36px rgba(91,53,232,0.24)",
              }}
            >
              Ajouter utilisateur
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Box
      sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(4, minmax(0, 1fr))" },
          gap: 2,
          mb: 2.5,
        }}
      >
        {[
          { label: "Utilisateurs", value: stats.total, icon: <ManageAccountsIcon />, color: "#5B35E8" },
          { label: "Actifs", value: stats.active, icon: <PersonSearchIcon />, color: "#16A34A" },
          { label: "Managers", value: stats.managers, icon: <SupervisorAccountIcon />, color: "#0284C7" },
          { label: "Consultants", value: stats.consultants, icon: <PersonSearchIcon />, color: "#059669" },
        ].map((item) => (
          <Card key={item.label} elevation={0} sx={{ borderRadius: 4, border: "1px solid #E5E7EB", boxShadow: "0 14px 38px rgba(15,23,42,0.05)" }}>
            <CardContent>
              <Stack direction="row" spacing={1.2} alignItems="center">
                <Box
      sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 3,
                    display: "grid",
                    placeItems: "center",
                    color: item.color,
                    bgcolor: `${item.color}14`,
                  }}
                >
                  {item.icon}
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 900, textTransform: "uppercase" }}>
                    {item.label}
                  </Typography>
                  <Typography sx={{ fontSize: 26, fontWeight: 950, color: "#0F172A" }}>
                    {item.value}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Card elevation={0} sx={{ borderRadius: 5, border: "1px solid #E5E7EB", boxShadow: "0 18px 45px rgba(15,23,42,0.06)" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Box>
              <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0F172A" }}>
                Comptes plateforme
              </Typography>
              <Typography sx={{ fontSize: 13, color: "#64748B" }}>
                Vue Admin pour gérer les utilisateurs et contrôler leurs accès.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Chip label={`${stats.invited} invité(s)`} sx={{ fontWeight: 800, bgcolor: "#FFF7ED", color: "#C2410C" }} />
              <Chip label={`${stats.suspended} suspendu(s)`} sx={{ fontWeight: 800, bgcolor: "#FEF2F2", color: "#DC2626" }} />
            </Stack>
          </Stack>

          <Divider sx={{ mb: 1.5 }} />

          <Box sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 920 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Utilisateur</TableCell>
                  <TableCell>Rôle</TableCell>
                  <TableCell>Statut</TableCell>
                  <TableCell>Périmètre d’accès</TableCell>
                  <TableCell>Dernière activité</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.2} alignItems="center">
                        <Avatar
      sx={{
                            bgcolor: roleMeta[user.role].bg,
                            color: roleMeta[user.role].color,
                            fontWeight: 950,
                          }}
                        >
                          {initials(user.name)}
                        </Avatar>
                        <Box>
                          <Typography sx={{ fontWeight: 950, color: "#0F172A" }}>
                            {user.name}
                          </Typography>
                          <Typography sx={{ fontSize: 12, color: "#64748B" }}>
                            {user.email}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Chip
      size="small"
                        label={roleMeta[user.role].label}
                        sx={{
                          fontWeight: 850,
                          bgcolor: roleMeta[user.role].bg,
                          color: roleMeta[user.role].color,
                        }}
                      />
                    </TableCell>

                    <TableCell>
                      <Chip
      size="small"
                        label={statusMeta[user.status].label}
                        color={statusMeta[user.status].color}
                        sx={{ fontWeight: 850 }}
                      />
                    </TableCell>

                    <TableCell sx={{ maxWidth: 340 }}>
                      <Typography sx={{ fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
                        {user.scope}
                      </Typography>
                    </TableCell>

                    <TableCell>{user.lastActive}</TableCell>

                    <TableCell align="right">
                      <IconButton size="small" onClick={() => openEdit(user)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small" onClick={() => toggleSuspend(user.id)}>
                        <BlockIcon />
                      </IconButton>
                      <IconButton size="small" onClick={() => remove(user.id)}>
                        <DeleteOutlineIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editId ? "Modifier utilisateur" : "Ajouter utilisateur"}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: 2 }}>
          <TextField label="Nom complet" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField select label="Rôle" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
            <MenuItem value="ADMIN">Administrateur</MenuItem>
            <MenuItem value="MANAGER">Manager Commercial</MenuItem>
            <MenuItem value="CONSULTANT">Consultant</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Annuler</Button>
          <Button variant="contained" onClick={save}>Sauvegarder</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
