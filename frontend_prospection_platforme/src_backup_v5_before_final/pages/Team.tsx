import React, { useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Drawer,
  Divider,
  IconButton,
  LinearProgress,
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
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityIcon from "@mui/icons-material/Visibility";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import InsightsIcon from "@mui/icons-material/Insights";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import StarIcon from "@mui/icons-material/Star";
import PageHeader from "../components/PageHeader";
import { useToast } from "../components/ToastProvider";

type ConsultantStatus = "ACTIVE" | "INVITED" | "INACTIVE";
type ConsultantLevel = "Senior" | "Confirme" | "Junior";

type Consultant = {
  id: string;
  name: string;
  email: string;
  level: ConsultantLevel;
  status: ConsultantStatus;
  lastActive: string;
  discoveries: number;
  reports: number;
  prospects: number;
  hotProspects: number;
  avgScore: number;
  conversionRate: number;
  focus: string;
};

const statusMeta: Record<ConsultantStatus, { label: string; color: "success" | "warning" | "default" }> = {
  ACTIVE: { label: "Actif", color: "success" },
  INVITED: { label: "Invite", color: "warning" },
  INACTIVE: { label: "Inactif", color: "default" },
};

const levelColors: Record<ConsultantLevel, { bg: string; color: string }> = {
  Senior: { bg: "#FEF3C7", color: "#B45309" },
  Confirme: { bg: "#EEF2FF", color: "#4338CA" },
  Junior: { bg: "#F0FDF4", color: "#15803D" },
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

function performanceLabel(value: number): { label: string; color: string } {
  if (value >= 80) return { label: "Excellent", color: "#16A34A" };
  if (value >= 65) return { label: "Bon", color: "#6254E8" };
  if (value >= 45) return { label: "Moyen", color: "#D97706" };
  return { label: "A suivre", color: "#DC2626" };
}

const avatarColors = [
  { bg: "#EEF2FF", color: "#4F46E5" },
  { bg: "#FDF4FF", color: "#9333EA" },
  { bg: "#ECFDF5", color: "#059669" },
  { bg: "#FFF7ED", color: "#EA580C" },
  { bg: "#EFF6FF", color: "#2563EB" },
];

export default function Team() {
  const { toast } = useToast();

  const [consultants, setConsultants] = useState<Consultant[]>([
    {
      id: "c1",
      name: "Sarra Ben Ali",
      email: "sarra.manager@confoline.io",
      level: "Senior",
      status: "ACTIVE",
      lastActive: "Aujourd'hui, 09:20",
      discoveries: 18,
      reports: 16,
      prospects: 42,
      hotProspects: 7,
      avgScore: 78,
      conversionRate: 82,
      focus: "Comptes SaaS et plateformes digitales",
    },
    {
      id: "c2",
      name: "Yassine Trabelsi",
      email: "yassine.consultant@confoline.io",
      level: "Confirme",
      status: "ACTIVE",
      lastActive: "Hier, 17:45",
      discoveries: 12,
      reports: 10,
      prospects: 31,
      hotProspects: 4,
      avgScore: 71,
      conversionRate: 68,
      focus: "Qualification ITSM et observabilite",
    },
    {
      id: "c3",
      name: "Nour Gharbi",
      email: "nour.consultant@confoline.io",
      level: "Junior",
      status: "ACTIVE",
      lastActive: "Hier, 11:05",
      discoveries: 8,
      reports: 7,
      prospects: 19,
      hotProspects: 2,
      avgScore: 63,
      conversionRate: 58,
      focus: "Prospection PME et analyse de signaux",
    },
    {
      id: "c4",
      name: "Nouveau Consultant",
      email: "new.consultant@confoline.io",
      level: "Junior",
      status: "INVITED",
      lastActive: "-",
      discoveries: 0,
      reports: 0,
      prospects: 0,
      hotProspects: 0,
      avgScore: 0,
      conversionRate: 0,
      focus: "En attente d'activation",
    },
  ]);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<ConsultantLevel>("Junior");
  const [focus, setFocus] = useState("");

  const stats = useMemo(() => {
    const active = consultants.filter((c) => c.status === "ACTIVE").length;
    const invited = consultants.filter((c) => c.status === "INVITED").length;
    const discoveries = consultants.reduce((sum, c) => sum + c.discoveries, 0);
    const reports = consultants.reduce((sum, c) => sum + c.reports, 0);
    const hotProspects = consultants.reduce((sum, c) => sum + c.hotProspects, 0);
    const avgScore =
      consultants.length > 0
        ? Math.round(consultants.reduce((sum, c) => sum + c.avgScore, 0) / consultants.length)
        : 0;
    return { active, invited, discoveries, reports, hotProspects, avgScore };
  }, [consultants]);

  const topConsultant = useMemo(() => {
    return [...consultants].sort((a, b) => b.conversionRate - a.conversionRate)[0];
  }, [consultants]);

  const openInvite = () => {
    setEditId(null);
    setName("");
    setEmail("");
    setLevel("Junior");
    setFocus("");
    setOpen(true);
  };

  const openEdit = (consultant: Consultant) => {
    setEditId(consultant.id);
    setName(consultant.name);
    setEmail(consultant.email);
    setLevel(consultant.level);
    setFocus(consultant.focus);
    setOpen(true);
  };

  const save = () => {
    if (name.trim().length < 2 || !email.includes("@")) {
      toast("Veuillez saisir un nom et un email valides.", "error");
      return;
    }
    if (editId) {
      setConsultants((current) =>
        current.map((c) =>
          c.id === editId
            ? { ...c, name: name.trim(), email: email.trim(), level, focus: focus.trim() || c.focus }
            : c
        )
      );
      toast("Consultant mis a jour.", "success");
    } else {
      setConsultants((current) => [
        {
          id: "c" + Date.now(),
          name: name.trim(),
          email: email.trim(),
          level,
          status: "INVITED",
          lastActive: "-",
          discoveries: 0,
          reports: 0,
          prospects: 0,
          hotProspects: 0,
          avgScore: 0,
          conversionRate: 0,
          focus: focus.trim() || "En attente d'activation",
        },
        ...current,
      ]);
      toast("Invitation consultant envoyee.", "success");
    }
    setOpen(false);
  };

  const remove = (id: string) => {
    setConsultants((current) => current.filter((c) => c.id !== id));
    toast("Consultant retire de la vue equipe.", "info");
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
      title="Team"
        subtitle="Supervision de l'activite des consultants par le Manager Commercial."
        chip={`${consultants.length} consultants`}
        actions={[
          { label: "Inviter consultant", variant: "contained", icon: <AddIcon />, onClick: openInvite },
        ]}
      />

      {/* Hero banner */}
      <Card
      elevation={0}
        sx={{
          mb: 3,
          borderRadius: 5,
          overflow: "hidden",
          border: "1px solid rgba(98,84,232,0.18)",
          background:
            "radial-gradient(circle at top left, rgba(98,84,232,0.18), transparent 36%), linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 60%, #F0EEFF 100%)",
          boxShadow: "0 24px 70px rgba(15,23,42,0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack
      direction={{ xs: "column", lg: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", lg: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
      sx={{
                  width: 60,
                  height: 60,
                  borderRadius: 4,
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  background: "linear-gradient(135deg, #6254E8, #7C3AED)",
                  boxShadow: "0 18px 38px rgba(98,84,232,0.30)",
                  flexShrink: 0,
                }}
              >
                <PeopleAltIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: { xs: 22, md: 32 }, fontWeight: 950, color: "#0F172A", letterSpacing: "-0.04em" }}>
                  Pilotage des consultants
                </Typography>
                <Typography sx={{ color: "#64748B", maxWidth: 680, mt: 0.5, fontSize: 14 }}>
                  Suivez la contribution de chaque consultant : discoveries, rapports, prospects qualifies et performance commerciale.
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label="Manager view" sx={{ fontWeight: 900, bgcolor: "#EEF2FF", color: "#4F46E5", borderRadius: 2 }} />
              <Chip label="Activite commerciale" sx={{ fontWeight: 900, bgcolor: "#ECFDF5", color: "#047857", borderRadius: 2 }} />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <Box
      sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)", xl: "repeat(6, 1fr)" },
          gap: 2,
          mb: 3,
        }}
      >
        {[
          { label: "Consultants actifs", value: stats.active, icon: <PeopleAltIcon />, color: "#6254E8", bg: "#EEF2FF" },
          { label: "Invitations", value: stats.invited, icon: <AddIcon />, color: "#D97706", bg: "#FEF3C7" },
          { label: "Discoveries", value: stats.discoveries, icon: <InsightsIcon />, color: "#0891B2", bg: "#E0F2FE" },
          { label: "Rapports generes", value: stats.reports, icon: <AssignmentTurnedInIcon />, color: "#16A34A", bg: "#DCFCE7" },
          { label: "Prospects HOT", value: stats.hotProspects, icon: <TrendingUpIcon />, color: "#DC2626", bg: "#FEE2E2" },
          { label: "Score moyen", value: `${stats.avgScore}/100`, icon: <VisibilityIcon />, color: "#7C3AED", bg: "#F3E8FF" },
        ].map((item) => (
          <Card
      key={item.label}
            elevation={0}
            sx={{
              borderRadius: 4,
              border: "1px solid #E5E7EB",
              boxShadow: "0 4px 20px rgba(15,23,42,0.06)",
              transition: "transform 0.2s, box-shadow 0.2s",
              "&:hover": { transform: "translateY(-3px)", boxShadow: "0 12px 32px rgba(15,23,42,0.10)" },
            }}
          >
            <CardContent sx={{ p: 2 }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box
      sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 3,
                    display: "grid",
                    placeItems: "center",
                    color: item.color,
                    bgcolor: item.bg,
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11, color: "#64748B", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {item.label}
                  </Typography>
                  <Typography sx={{ fontSize: 26, fontWeight: 950, color: "#0F172A", lineHeight: 1.1 }}>
                    {item.value}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Main grid: table + sidebar */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 320px" }, gap: 2.5 }}>

        {/* Consultants table */}
        <Card elevation={0} sx={{ borderRadius: 5, border: "1px solid #E5E7EB", boxShadow: "0 18px 45px rgba(15,23,42,0.06)" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
              <Box>
                <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#0F172A" }}>
                  Activite des consultants
                </Typography>
                <Typography sx={{ fontSize: 13, color: "#64748B", mt: 0.3 }}>
                  Vue operationnelle - charge, performance et resultats de chaque consultant.
                </Typography>
              </Box>
            </Stack>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 880 }}>
                <TableHead>
                  <TableRow sx={{ "& .MuiTableCell-head": { bgcolor: "#F8FAFC", fontWeight: 800, fontSize: 12, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" } }}>
                    <TableCell>Consultant</TableCell>
                                                            <TableCell>Discoveries</TableCell>
                    <TableCell>Rapports</TableCell>
                    <TableCell>Performance</TableCell>
                    <TableCell>Derniere activite</TableCell>
                    <TableCell>Statut</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {consultants.map((consultant, idx) => {
                    const perf = performanceLabel(consultant.conversionRate);
                    const avatarColor = avatarColors[idx % avatarColors.length];
                    const lvlColor = levelColors[consultant.level];
                    return (
                      <TableRow
      key={consultant.id}
                        hover ?? sx={{ "&:hover": { bgcolor: "#F8FAFF" }, transition: "background 0.15s" }}
                      >
                        <TableCell sx={{ minWidth: 220 }}>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Avatar sx={{ width: 40, height: 40, bgcolor: avatarColor.bg, color: avatarColor.color, fontWeight: 950, fontSize: 14 }}>
                              {initials(consultant.name)}
                            </Avatar>
                            <Box>
                              <Typography sx={{ fontWeight: 900, color: "#0F172A", fontSize: 14, whiteSpace: "nowrap" }}>
                                {consultant.name}
                              </Typography>
                              <Typography sx={{ fontSize: 12, color: "#94A3B8", whiteSpace: "nowrap" }}>
                                {consultant.email}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        
                        
                        <TableCell>
                          <Typography sx={{ fontWeight: 900, fontSize: 16, color: "#0891B2" }}>
                            {consultant.discoveries}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontWeight: 900, fontSize: 16, color: "#16A34A" }}>
                            {consultant.reports}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ minWidth: 160 }}>
                          <Stack spacing={0.6}>
                            <Stack direction="row" justifyContent="space-between">
                              <Typography sx={{ fontSize: 12, fontWeight: 800, color: perf.color }}>
                                {perf.label}
                              </Typography>
                              <Typography sx={{ fontSize: 12, color: "#6254E8", fontWeight: 900 }}>
                                {consultant.conversionRate}%
                              </Typography>
                            </Stack>
                            <LinearProgress
      variant="determinate"
                              value={consultant.conversionRate}
                              sx={{
                                height: 6,
                                borderRadius: 999,
                                bgcolor: "#EEF2F7",
                                "& .MuiLinearProgress-bar": {
                                  borderRadius: 999,
                                  background: "linear-gradient(90deg, #6254E8, #7C3AED)",
                                },
                              }}
                            />
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: 13, color: "#64748B" }}>{consultant.lastActive}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
      size="small"
                            label={statusMeta[consultant.status].label}
                            color={statusMeta[consultant.status].color}
                            sx={{ fontWeight: 800, borderRadius: 2 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <IconButton
      size="small"
                              onClick={() => openEdit(consultant)}
                              sx={{ color: "#6254E8", "&:hover": { bgcolor: "#EEF2FF" } }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
      size="small"
                              onClick={() => remove(consultant.id)}
                              sx={{ color: "#DC2626", "&:hover": { bgcolor: "#FEE2E2" } }}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          </CardContent>
        </Card>

        {/* Right sidebar */}
        <Stack spacing={2.5}>
          {/* Top consultant card */}
          <Card
      elevation={0}
            sx={{
              borderRadius: 5,
              border: "1px solid #E5E7EB",
              boxShadow: "0 18px 45px rgba(15,23,42,0.06)",
              overflow: "hidden",
            }}
          >
            <Box sx={{ background: "linear-gradient(135deg, #6254E8, #7C3AED)", p: 2, pb: 1.5 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <EmojiEventsIcon sx={{ color: "#FCD34D", fontSize: 22 }} />
                <Typography sx={{ fontSize: 15, fontWeight: 950, color: "#fff" }}>
                  Consultant le plus performant
                </Typography>
              </Stack>
            </Box>
            <CardContent sx={{ p: 2.5 }}>
              {topConsultant && (
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ width: 52, height: 52, bgcolor: "#EEF2FF", color: "#4F46E5", fontWeight: 950, fontSize: 18, border: "3px solid #E0E7FF" }}>
                      {initials(topConsultant.name)}
                    </Avatar>
                    <Box>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Typography sx={{ fontWeight: 950, color: "#0F172A", fontSize: 15 }}>
                          {topConsultant.name}
                        </Typography>
                        <StarIcon sx={{ fontSize: 16, color: "#F59E0B" }} />
                      </Stack>
                      <Typography sx={{ fontSize: 12, color: "#64748B", mt: 0.2 }}>{topConsultant.focus}</Typography>
                    </Box>
                  </Stack>
                  <Divider />
                  <Stack spacing={1.5}>
                    {[
                      { label: "Conversion", value: `${topConsultant.conversionRate}%`, color: "#16A34A" },
                      { label: "Score moyen", value: `${topConsultant.avgScore}/100`, color: "#6254E8" },
                      { label: "Prospects HOT", value: String(topConsultant.hotProspects), color: "#DC2626" },
                      { label: "Rapports", value: String(topConsultant.reports), color: "#0891B2" },
                    ].map((item) => (
                      <Stack key={item.label} direction="row" justifyContent="space-between" alignItems="center">
                        <Typography sx={{ color: "#64748B", fontSize: 13 }}>{item.label}</Typography>
                        <Typography sx={{ fontWeight: 950, color: item.color, fontSize: 14 }}>{item.value}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Stack>
              )}
            </CardContent>
          </Card>

          {/* Manager insight card */}
          <Card
      elevation={0}
            sx={{
              borderRadius: 5,
              border: "1px solid #E5E7EB",
              boxShadow: "0 18px 45px rgba(15,23,42,0.06)",
              background: "linear-gradient(135deg, #FAFBFF, #F4F1FF)",
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Typography sx={{ fontSize: 15, fontWeight: 950, color: "#0F172A", mb: 1 }}>
                Lecture manageriale
              </Typography>
              <Stack spacing={1}>
                {[
                  `${stats.active} consultant(s) actifs sur ${consultants.length} au total`,
                  `${stats.discoveries} discoveries lancees ce cycle`,
                  `${stats.hotProspects} prospects HOT a suivre en priorite`,
                  `Score moyen de l'equipe : ${stats.avgScore}/100`,
                ].map((insight, i) => (
                  <Stack key={i} direction="row" spacing={1} alignItems="flex-start">
                    <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "#6254E8", mt: 0.7, flexShrink: 0 }} />
                    <Typography sx={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>{insight}</Typography>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>

      {/* Drawer - Invite / Edit */}
      <Drawer
      anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 440 },
            borderTopRightRadius: { xs: 0, sm: 28 },
            borderBottomRightRadius: { xs: 0, sm: 28 },
            overflow: "hidden",
            boxShadow: "0 30px 90px rgba(15,23,42,0.22)",
          },
        }}
      >
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(180deg, #FFFFFF 0%, #F8FAFF 55%, #F4F1FF 100%)" }}>
          <Box sx={{ p: 3, color: "#fff", background: "linear-gradient(135deg, #6254E8, #7C3AED)" }}>
            <Typography sx={{ fontSize: 24, fontWeight: 950, letterSpacing: "-0.03em" }}>
              {editId ? "Modifier consultant" : "Inviter consultant"}
            </Typography>
            <Typography sx={{ mt: 0.8, fontSize: 13.5, opacity: 0.9, lineHeight: 1.6 }}>
              Ajoutez ou mettez a jour un consultant rattache a la supervision commerciale.
            </Typography>
          </Box>

          <Box sx={{ p: 3, display: "grid", gap: 2.2, flex: 1, alignContent: "start" }}>
            <TextField label="Nom complet" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
            <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth />
            <TextField
        select
        label="Niveau"
              value={level}
              onChange={(e) => setLevel(e.target.value as ConsultantLevel)}
              fullWidth
            >
              <MenuItem value="Senior">Senior</MenuItem>
              <MenuItem value="Confirme">Confirme</MenuItem>
              <MenuItem value="Junior">Junior</MenuItem>
            </TextField>
            <TextField
      label="Focus commercial"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              fullWidth
        multiline
        minRows={3}
              placeholder="Exemple : qualification ITSM, SaaS, observabilite, comptes PME..."
            />
            <Card elevation={0} sx={{ borderRadius: 4, border: "1px solid #E5E7EB", bgcolor: "#FFFFFF" }}>
              <CardContent sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 950, color: "#0F172A", mb: 0.5, fontSize: 14 }}>
                  Contexte Manager
                </Typography>
                <Typography sx={{ fontSize: 13, color: "#64748B", lineHeight: 1.7 }}>
                  Ce consultant apparaitra dans la vue d'activite avec ses discoveries,
                  rapports generes, prospects qualifies et indicateurs de performance.
                </Typography>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ p: 2.5, borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "flex-end", gap: 1.2, bgcolor: "rgba(255,255,255,0.88)", backdropFilter: "blur(14px)" }}>
            <Button onClick={() => setOpen(false)} sx={{ borderRadius: 3, fontWeight: 850 }}>
              Annuler
            </Button>
            <Button
      variant="contained"
              onClick={save}
              sx={{
                borderRadius: 3,
                fontWeight: 900,
                background: "linear-gradient(135deg, #6254E8, #7C3AED)",
                boxShadow: "0 14px 30px rgba(98,84,232,0.25)",
              }}
            >
              Sauvegarder
            </Button>
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
}


