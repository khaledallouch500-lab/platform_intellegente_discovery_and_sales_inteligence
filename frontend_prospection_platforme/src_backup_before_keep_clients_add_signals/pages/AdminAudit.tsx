import React from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import SecurityIcon from "@mui/icons-material/Security";
import HistoryIcon from "@mui/icons-material/History";
import LoginIcon from "@mui/icons-material/Login";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

type AuditSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type AuditStatus = "SUCCESS" | "FAILED";

type AuditLog = {
  id: string;
  date: string;
  user: string;
  role: string;
  module: string;
  action: string;
  ip: string;
  severity: AuditSeverity;
  status: AuditStatus;
};

const severityMeta: Record<AuditSeverity, { label: string; color: string; bg: string }> = {
  LOW: { label: "Faible", color: "#059669", bg: "#ECFDF5" },
  MEDIUM: { label: "Moyen", color: "#D97706", bg: "#FFF7ED" },
  HIGH: { label: "Élevé", color: "#DC2626", bg: "#FEF2F2" },
  CRITICAL: { label: "Critique", color: "#7F1D1D", bg: "#FEE2E2" },
};

const logs: AuditLog[] = [
  {
    id: "a1",
    date: "2026-05-17 09:12:44",
    user: "Admin B2B",
    role: "ADMIN",
    module: "Users",
    action: "Création de compte consultant",
    ip: "127.0.0.1",
    severity: "MEDIUM",
    status: "SUCCESS",
  },
  {
    id: "a2",
    date: "2026-05-17 09:25:18",
    user: "Yassine Consultant",
    role: "CONSULTANT",
    module: "Discovery",
    action: "Lancement d’une discovery",
    ip: "127.0.0.1",
    severity: "LOW",
    status: "SUCCESS",
  },
  {
    id: "a3",
    date: "2026-05-17 10:03:02",
    user: "Sarra Manager",
    role: "MANAGER",
    module: "Scoring",
    action: "Modification des règles de scoring",
    ip: "127.0.0.1",
    severity: "HIGH",
    status: "SUCCESS",
  },
  {
    id: "a4",
    date: "2026-05-17 10:18:39",
    user: "unknown@test.com",
    role: "SYSTEM",
    module: "Auth",
    action: "Tentative de connexion échouée",
    ip: "192.168.1.42",
    severity: "CRITICAL",
    status: "FAILED",
  },
];

export default function AdminAudit() {
  const total = logs.length;
  const failed = logs.filter((log) => log.status === "FAILED").length;
  const critical = logs.filter((log) => log.severity === "CRITICAL").length;
  const auth = logs.filter((log) => log.module === "Auth").length;

  return (
    <Box sx={{ pb: 5 }}>
      <Card
      elevation={0}
        sx={{
          mb: 2.5,
          borderRadius: 5,
          border: "1px solid rgba(220,38,38,0.14)",
          background:
            "radial-gradient(circle at top left, rgba(220,38,38,0.14), transparent 34%), linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 55%, #FFF1F2 100%)",
          boxShadow: "0 24px 70px rgba(15,23,42,0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
      sx={{
                width: 58,
                height: 58,
                borderRadius: 4,
                display: "grid",
                placeItems: "center",
                color: "#fff",
                background: "linear-gradient(135deg, #DC2626, #7C3AED)",
              }}
            >
              <SecurityIcon sx={{ fontSize: 32 }} />
            </Box>

            <Box>
              <Typography sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 950, color: "#0F172A" }}>
                Journaux système
              </Typography>
              <Typography sx={{ color: "#64748B", maxWidth: 820, mt: 0.7 }}>
                Suivi des actions sensibles : qui a fait quoi, quand, depuis quelle adresse IP.
              </Typography>
            </Box>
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
          { label: "Événements", value: total, color: "#6254E8", icon: <HistoryIcon /> },
          { label: "Échecs", value: failed, color: "#DC2626", icon: <WarningAmberIcon /> },
          { label: "Critiques", value: critical, color: "#7F1D1D", icon: <SecurityIcon /> },
          { label: "Auth", value: auth, color: "#D97706", icon: <LoginIcon /> },
        ].map((item) => (
          <Card key={item.label} elevation={0} sx={{ borderRadius: 4, border: "1px solid #E5E7EB" }}>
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
                  <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 900 }}>
                    {item.label}
                  </Typography>
                  <Typography sx={{ fontSize: 27, fontWeight: 950, color: item.color }}>
                    {item.value}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Card elevation={0} sx={{ borderRadius: 5, border: "1px solid #E5E7EB" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0F172A" }}>
            Historique des actions
          </Typography>
          <Typography sx={{ fontSize: 13, color: "#64748B", mb: 2 }}>
            Journal de traçabilité pour l’administrateur.
          </Typography>

          <Divider sx={{ mb: 1.5 }} />

          <Box sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Utilisateur</TableCell>
                  <TableCell>Module</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>IP</TableCell>
                  <TableCell>Criticité</TableCell>
                  <TableCell>Statut</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>{log.date}</TableCell>
                    <TableCell>
                      <Typography sx={{ fontWeight: 900 }}>{log.user}</Typography>
                      <Typography sx={{ fontSize: 12, color: "#64748B" }}>{log.role}</Typography>
                    </TableCell>
                    <TableCell>{log.module}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>{log.ip}</TableCell>
                    <TableCell>
                      <Chip
      size="small"
                        label={severityMeta[log.severity].label}
                        sx={{
                          fontWeight: 850,
                          bgcolor: severityMeta[log.severity].bg,
                          color: severityMeta[log.severity].color,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
      size="small"
                        label={log.status === "SUCCESS" ? "Succès" : "Échec"}
                        color={log.status === "SUCCESS" ? "success" : "error"}
                        sx={{ fontWeight: 850 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
