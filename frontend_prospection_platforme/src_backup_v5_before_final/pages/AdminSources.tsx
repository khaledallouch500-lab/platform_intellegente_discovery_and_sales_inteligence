import React, { useMemo, useState } from "react";
import {
  Box, Button, Card, CardContent, Chip, Divider, Drawer,
  IconButton, MenuItem, Stack, Switch, Table, TableBody,
  TableCell, TableHead, TableRow, TextField,
  Typography,
} from "@mui/material";
import SettingsSuggestIcon from "@mui/icons-material/SettingsSuggest";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import RateReviewIcon from "@mui/icons-material/RateReview";
import NewspaperIcon from "@mui/icons-material/Newspaper";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import PsychologyIcon from "@mui/icons-material/Psychology";
import TuneIcon from "@mui/icons-material/Tune";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PageHeader from "../components/PageHeader";

type SourceStatus = "ACTIVE" | "PAUSED" | "ERROR";
type SourceType = "Collecte" | "Analyse" | "Enrichissement";

// Per-engine config shapes
type WebsiteConfig = {
  timeout: number;
  pages: string[];
};
type LinkedInConfig = {
  maxProfiles: number;
  timeout: number;
  pages: string[];
};
type ReviewsConfig = { maxComments: number };
type NewsConfig = { maxArticles: number; apiKey: string; provider: "gnews" | "pappers" | "yahoo" };
type FinanceConfig = { apiKey: string; provider: "pappers" | "yahoo" };
type NlpConfig = { maxInputs: number; prompt: string };

type EngineConfig =
  | { kind: "website"; cfg: WebsiteConfig }
  | { kind: "linkedin"; cfg: LinkedInConfig }
  | { kind: "reviews"; cfg: ReviewsConfig }
  | { kind: "news"; cfg: NewsConfig }
  | { kind: "finance"; cfg: FinanceConfig }
  | { kind: "nlp"; cfg: NlpConfig }
  | { kind: "other" };

type SourceEngine = {
  id: string;
  name: string;
  description: string;
  type: SourceType;
  status: SourceStatus;
  priority: "Haute" | "Moyenne" | "Basse";
  lastSync: string;
  coverage: number;
  enabled: boolean;
  config: EngineConfig;
};

const DEFAULT_NLP_PROMPT = `Tu es un agent IA de détection de problèmes pour une plateforme Sales Intelligence de Confoline. Ta mission :
Analyser uniquement les articles, reviews, commentaires utilisateurs et signaux NLP fournis.
Détecter seulement les problèmes liés à la qualité logicielle, performance, monitoring, incidents, disponibilité, support, tickets, tests ou observabilité.`;

const WEBSITE_PAGES = ["about", "team", "produits", "clients", "contact", "partners", "services", "home"];
const LINKEDIN_PAGES = ["about", "services", "people", "home"];

const statusMeta: Record<SourceStatus, { label: string; color: "success" | "warning" | "error"; icon: React.ReactNode }> = {
  ACTIVE: { label: "Actif", color: "success", icon: <CheckCircleIcon fontSize="small" /> },
  PAUSED: { label: "Pause", color: "warning", icon: <VisibilityIcon fontSize="small" /> },
  ERROR: { label: "Erreur", color: "error", icon: <ErrorOutlineIcon fontSize="small" /> },
};

function sourceIcon(id: string) {
  if (id === "s1") return <TravelExploreIcon />;
  if (id === "s2") return <LinkedInIcon />;
  if (id === "s3") return <RateReviewIcon />;
  if (id === "s4") return <NewspaperIcon />;
  if (id === "s5") return <AccountBalanceIcon />;
  if (id === "s6") return <PsychologyIcon />;
  return <SettingsSuggestIcon />;
}

const iconBg: Record<string, { bg: string; color: string }> = {
  s1: { bg: "#EEF2FF", color: "#4F46E5" },
  s2: { bg: "#EFF6FF", color: "#0A66C2" },
  s3: { bg: "#FFF7ED", color: "#EA580C" },
  s4: { bg: "#F0FDF4", color: "#15803D" },
  s5: { bg: "#FDF4FF", color: "#9333EA" },
  s6: { bg: "#FEF3C7", color: "#B45309" },
};

export default function AdminSources() {
  const [sources, setSources] = useState<SourceEngine[]>([
    { id: "s1", name: "Website Scraper", description: "Collecte des pages publiques, services, clients, partenaires et technologies détectées.", type: "Collecte", status: "ACTIVE", priority: "Haute", lastSync: "Aujourd'hui, 09:12", coverage: 92, enabled: true, config: { kind: "website", cfg: { timeout: 3000, pages: ["about", "team", "produits", "clients", "contact", "partners"] } } },
    { id: "s2", name: "LinkedIn Collector", description: "Collecte les informations entreprise et les membres publics lorsque la session est disponible.", type: "Enrichissement", status: "PAUSED", priority: "Haute", lastSync: "Hier, 18:30", coverage: 61, enabled: false, config: { kind: "linkedin", cfg: { maxProfiles: 12, timeout: 200, pages: ["about", "services", "people", "home"] } } },
    { id: "s3", name: "Reviews Analyzer", description: "Récupère et analyse les avis clients pour détecter les problèmes, irritants et signaux faibles.", type: "Analyse", status: "ACTIVE", priority: "Moyenne", lastSync: "Aujourd'hui, 08:55", coverage: 78, enabled: true, config: { kind: "reviews", cfg: { maxComments: 10 } } },
    { id: "s4", name: "News Collector", description: "Surveille les articles et actualités pour identifier timing, croissance, crise ou signaux stratégiques.", type: "Collecte", status: "ACTIVE", priority: "Moyenne", lastSync: "Aujourd'hui, 08:41", coverage: 84, enabled: true, config: { kind: "news", cfg: { maxArticles: 15, apiKey: "gnews-api-key-xxx", provider: "gnews" } } },
    { id: "s5", name: "Finance Enrichment", description: "Enrichit les entreprises avec des données financières publiques et indicateurs de capacité.", type: "Enrichissement", status: "ACTIVE", priority: "Moyenne", lastSync: "Aujourd'hui, 07:50", coverage: 73, enabled: true, config: { kind: "finance", cfg: { apiKey: "", provider: "pappers" } } },
    { id: "s6", name: "Moteur NLP", description: "Analyse sémantique des signaux collectés via Ollama pour détecter les problèmes et irritants.", type: "Analyse", status: "ACTIVE", priority: "Haute", lastSync: "Aujourd'hui, 09:25", coverage: 96, enabled: true, config: { kind: "nlp", cfg: { maxInputs: 25, prompt: DEFAULT_NLP_PROMPT } } },
  ]);

  const [selected, setSelected] = useState<SourceEngine | null>(null);
  const [localCfg, setLocalCfg] = useState<EngineConfig>({ kind: "other" });

  const stats = useMemo(() => {
    const total = sources.length;
    const active = sources.filter((s) => s.status === "ACTIVE").length;
    const paused = sources.filter((s) => s.status === "PAUSED").length;
    const avgCoverage = Math.round(sources.reduce((sum, s) => sum + s.coverage, 0) / Math.max(total, 1));
    return { total, active, paused, avgCoverage };
  }, [sources]);

  const openConfig = (source: SourceEngine) => {
    setSelected(source);
    setLocalCfg(JSON.parse(JSON.stringify(source.config)));
  };

  const toggleSource = (id: string) => {
    setSources((cur) => cur.map((s) => s.id === id ? { ...s, enabled: !s.enabled, status: !s.enabled ? "ACTIVE" : "PAUSED" } : s));
  };

  const save = () => {
    if (!selected) return;
    setSources((cur) => cur.map((s) => s.id === selected.id ? { ...s, config: localCfg } : s));
    setSelected(null);
  };

  // helpers for typed config
  const wCfg = localCfg.kind === "website" ? localCfg.cfg : null;
  const lCfg = localCfg.kind === "linkedin" ? localCfg.cfg : null;
  const rCfg = localCfg.kind === "reviews" ? localCfg.cfg : null;
  const nCfg = localCfg.kind === "news" ? localCfg.cfg : null;
  const fCfg = localCfg.kind === "finance" ? localCfg.cfg : null;
  const nlpCfg = localCfg.kind === "nlp" ? localCfg.cfg : null;

  const setW = (patch: Partial<WebsiteConfig>) => setLocalCfg({ kind: "website", cfg: { ...wCfg!, ...patch } });
  const setL = (patch: Partial<LinkedInConfig>) => setLocalCfg({ kind: "linkedin", cfg: { ...lCfg!, ...patch } });
  const setR = (patch: Partial<ReviewsConfig>) => setLocalCfg({ kind: "reviews", cfg: { ...rCfg!, ...patch } });
  const setN = (patch: Partial<NewsConfig>) => setLocalCfg({ kind: "news", cfg: { ...nCfg!, ...patch } });
  const setF = (patch: Partial<FinanceConfig>) => setLocalCfg({ kind: "finance", cfg: { ...fCfg!, ...patch } });
  const setNlp = (patch: Partial<NlpConfig>) => setLocalCfg({ kind: "nlp", cfg: { ...nlpCfg!, ...patch } });

  const togglePage = (page: string, pages: string[], setter: (pages: string[]) => void) => {
    setter(pages.includes(page) ? pages.filter((p) => p !== page) : [...pages, page]);
  };

  return (
    <Box sx={{ pb: 5 }}>
      <PageHeader
      title="Sources & Moteurs"
        subtitle="Configurez les paramètres de chaque moteur de collecte et d'analyse."
        chip={`${stats.active}/${stats.total} actifs`}
      />

      {/* Hero */}
      <Card elevation={0} sx={{ mb: 2.5, borderRadius: 5, overflow: "hidden", border: "1px solid rgba(8,145,178,0.16)", background: "radial-gradient(circle at top left, rgba(8,145,178,0.16), transparent 34%), linear-gradient(135deg,#FFFFFF 0%,#F8FAFF 55%,#ECFEFF 100%)", boxShadow: "0 24px 70px rgba(15,23,42,0.08)" }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={2}>
            <Box>
              <Typography sx={{ fontSize: { xs: 22, md: 30 }, fontWeight: 950, color: "#0F172A", letterSpacing: "-0.04em" }}>Sources et moteurs techniques</Typography>
              <Typography sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}>Activez, désactivez et configurez les paramètres de chaque moteur qui alimente le pipeline.</Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={`${stats.active} actifs`} sx={{ fontWeight: 900, bgcolor: "#DCFCE7", color: "#15803D", borderRadius: 2 }} />
              <Chip label={`${stats.paused} en pause`} sx={{ fontWeight: 900, bgcolor: "#FEF3C7", color: "#B45309", borderRadius: 2 }} />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Table */}
      <Card elevation={0} sx={{ borderRadius: 5, border: "1px solid #E5E7EB", boxShadow: "0 18px 45px rgba(15,23,42,0.06)" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow sx={{ "& .MuiTableCell-head": { bgcolor: "#F8FAFC", fontWeight: 800, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" } }}>
                  <TableCell sx={{ minWidth: 280 }}>Moteur</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Statut</TableCell>
                  <TableCell>Dernière sync</TableCell>
                  <TableCell>Activé</TableCell>
                  <TableCell align="right">Config</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sources.map((source) => {
                  const ic = iconBg[source.id] || { bg: "#F1F5F9", color: "#64748B" };
                  return (
                    <TableRow key={source.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFF" } }}>
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Box sx={{ width: 40, height: 40, borderRadius: 3, display: "grid", placeItems: "center", bgcolor: ic.bg, color: ic.color, flexShrink: 0 }}>{sourceIcon(source.id)}</Box>
                          <Box>
                            <Typography sx={{ fontWeight: 900, fontSize: 14, color: "#0F172A", whiteSpace: "nowrap" }}>{source.name}</Typography>
                            <Typography sx={{ fontSize: 12, color: "#94A3B8", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{source.description}</Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell><Chip size="small" label={source.type} sx={{ fontWeight: 800, borderRadius: 2, bgcolor: source.type === "Collecte" ? "#EEF2FF" : source.type === "Analyse" ? "#FEF3C7" : "#ECFDF5", color: source.type === "Collecte" ? "#4338CA" : source.type === "Analyse" ? "#B45309" : "#047857" }} /></TableCell>
                      <TableCell><Chip size="small" icon={statusMeta[source.status].icon as any} label={statusMeta[source.status].label} color={statusMeta[source.status].color} sx={{ fontWeight: 800, borderRadius: 2 }} /></TableCell>
                      <TableCell><Typography sx={{ fontSize: 13, color: "#64748B", whiteSpace: "nowrap" }}>{source.lastSync}</Typography></TableCell>
                      <TableCell><Switch checked={source.enabled} onChange={() => toggleSource(source.id)} sx={{ "& .MuiSwitch-thumb": { bgcolor: source.enabled ? "#6254E8" : undefined } }} /></TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => openConfig(source)} sx={{ color: "#6254E8", bgcolor: "#EEF2FF", borderRadius: 2, "&:hover": { bgcolor: "#E0E7FF" } }}>
                          <TuneIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>

      {/* Config Drawer */}
      <Drawer anchor="right" open={Boolean(selected)} onClose={() => setSelected(null)} PaperProps={{ sx: { width: { xs: "100%", sm: 500 }, borderTopLeftRadius: { xs: 0, sm: 28 }, borderBottomLeftRadius: { xs: 0, sm: 28 }, overflow: "hidden", boxShadow: "0 30px 90px rgba(15,23,42,0.22)" } }}>
        {selected && (
          <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(180deg,#FFFFFF 0%,#F8FAFF 55%,#ECFEFF 100%)" }}>
            {/* Header */}
            <Box sx={{ p: 3, color: "#fff", background: "linear-gradient(135deg,#0891B2,#6254E8)" }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: "rgba(255,255,255,0.2)", display: "grid", placeItems: "center" }}>{sourceIcon(selected.id)}</Box>
                <Box>
                  <Typography sx={{ fontSize: 20, fontWeight: 950 }}>{selected.name}</Typography>
                  <Typography sx={{ mt: 0.3, fontSize: 13, opacity: 0.88 }}>Configuration du moteur - Admin uniquement</Typography>
                </Box>
              </Stack>
            </Box>

            {/* Body */}
            <Box sx={{ p: 3, flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2.5 }}>

              {/* === WEBSITE SCRAPER === */}
              {wCfg && (
                <>
                  <SectionTitle>Timeout par page</SectionTitle>
                  <TextField label="Timeout (ms)" type="number" value={wCfg.timeout} onChange={(e) => setW({ timeout: Number(e.target.value) })} fullWidth helperText="Valeur actuelle dans le scraper : 3000 ms" />

                  <SectionTitle>Pages à scraper</SectionTitle>
                  <Typography sx={{ fontSize: 12, color: "#64748B", mb: 1 }}>
                    {wCfg.pages.length === 0 ? "Aucune page sélectionnée" : `${wCfg.pages.length} page${wCfg.pages.length > 1 ? "s" : ""} sélectionnée${wCfg.pages.length > 1 ? "s" : ""}`}
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
                    {WEBSITE_PAGES.map((page) => {
                      const selected = wCfg.pages.includes(page);
                      return (
                        <Box
      key={page}
                          onClick={() => togglePage(page, wCfg.pages, (pages) => setW({ pages }))}
                          sx={{
                            cursor: "pointer",
                            borderRadius: 3,
                            border: `2px solid ${selected ? "#6254E8" : "#E2E8F0"}`,
                            bgcolor: selected ? "rgba(98,84,232,0.06)" : "#FAFAFA",
                            p: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            transition: "all 0.15s",
                            "&:hover": { borderColor: "#6254E8", bgcolor: "rgba(98,84,232,0.04)" },
                          }}
                        >
                          <Typography sx={{ fontSize: 13, fontWeight: selected ? 800 : 600, color: selected ? "#6254E8" : "#475569", textTransform: "capitalize" }}>
                            {page}
                          </Typography>
                          <Box sx={{
                            width: 20, height: 20, borderRadius: "50%",
                            border: `2px solid ${selected ? "#6254E8" : "#CBD5E1"}`,
                            bgcolor: selected ? "#6254E8" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}>
                            {selected && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#fff" }} />}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </>
              )}

              {/* === LINKEDIN === */}
              {lCfg && (
                <>
                  <SectionTitle>Nombre maximal de profils</SectionTitle>
                  <TextField label="Max profils / membres" type="number" value={lCfg.maxProfiles} onChange={(e) => setL({ maxProfiles: Number(e.target.value) })} fullWidth helperText="Valeur actuelle dans le scraper : 12" />

                  <SectionTitle>Timeout de navigation (ms)</SectionTitle>
                  <TextField label="Timeout (ms)" type="number" value={lCfg.timeout} onChange={(e) => setL({ timeout: Number(e.target.value) })} fullWidth helperText="Valeur actuelle : 200 ms" />

                  <SectionTitle>Pages à analyser</SectionTitle>
                  <Typography sx={{ fontSize: 12, color: "#64748B", mb: 1 }}>
                    {lCfg.pages.length === 0 ? "Aucune page sélectionnée" : `${lCfg.pages.length} page${lCfg.pages.length > 1 ? "s" : ""} sélectionnée${lCfg.pages.length > 1 ? "s" : ""}`}
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
                    {LINKEDIN_PAGES.map((page) => {
                      const sel = lCfg.pages.includes(page);
                      return (
                        <Box
      key={page}
                          onClick={() => togglePage(page, lCfg.pages, (pages) => setL({ pages }))}
                          sx={{
                            cursor: "pointer",
                            borderRadius: 3,
                            border: `2px solid ${sel ? "#0A66C2" : "#E2E8F0"}`,
                            bgcolor: sel ? "rgba(10,102,194,0.06)" : "#FAFAFA",
                            p: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            transition: "all 0.15s",
                            "&:hover": { borderColor: "#0A66C2", bgcolor: "rgba(10,102,194,0.04)" },
                          }}
                        >
                          <Typography sx={{ fontSize: 13, fontWeight: sel ? 800 : 600, color: sel ? "#0A66C2" : "#475569", textTransform: "capitalize" }}>
                            {page}
                          </Typography>
                          <Box sx={{
                            width: 20, height: 20, borderRadius: "50%",
                            border: `2px solid ${sel ? "#0A66C2" : "#CBD5E1"}`,
                            bgcolor: sel ? "#0A66C2" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}>
                            {sel && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#fff" }} />}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </>
              )}

              {/* === REVIEWS === */}
              {rCfg && (
                <>
                  <SectionTitle>Nombre maximal de commentaires</SectionTitle>
                  <TextField label="Max commentaires" type="number" value={rCfg.maxComments} onChange={(e) => setR({ maxComments: Number(e.target.value) })} fullWidth helperText="Valeur actuelle dans le scraper : 10" />
                </>
              )}

              {/* === NEWS === */}
              {nCfg && (
                <>
                  <SectionTitle>Nombre maximal d'articles</SectionTitle>
                  <TextField label="Max articles à scraper" type="number" value={nCfg.maxArticles} onChange={(e) => setN({ maxArticles: Number(e.target.value) })} fullWidth helperText="Valeur actuelle : 15" />

                  <SectionTitle>Fournisseur de l'API</SectionTitle>
                  <TextField select label="Fournisseur" value={nCfg.provider} onChange={(e) => setN({ provider: e.target.value as any })} fullWidth>
                    <MenuItem value="gnews">GNews API</MenuItem>
                    <MenuItem value="pappers">Pappers</MenuItem>
                    <MenuItem value="yahoo">Yahoo Finance</MenuItem>
                  </TextField>

                  <TextField label="Clé API" value={nCfg.apiKey} onChange={(e) => setN({ apiKey: e.target.value })} fullWidth placeholder="Votre clé API GNews..." />
                </>
              )}

              {/* === FINANCE === */}
              {fCfg && (
                <>
                  <SectionTitle>Fournisseur de données financières</SectionTitle>
                  <TextField select label="Fournisseur" value={fCfg.provider} onChange={(e) => setF({ provider: e.target.value as any })} fullWidth>
                    <MenuItem value="pappers">Pappers</MenuItem>
                    <MenuItem value="yahoo">Yahoo Finance</MenuItem>
                  </TextField>

                  <TextField label="Clé API" value={fCfg.apiKey} onChange={(e) => setF({ apiKey: e.target.value })} fullWidth placeholder="Votre clé API Pappers..." />
                </>
              )}

              {/* === NLP === */}
              {nlpCfg && (
                <>
                  <SectionTitle>Nombre maximal d'inputs envoyés à Ollama</SectionTitle>
                  <TextField label="Max commentaires + articles" type="number" value={nlpCfg.maxInputs} onChange={(e) => setNlp({ maxInputs: Number(e.target.value) })} fullWidth helperText="Valeur actuelle : 25 inputs par analyse" />

                  <SectionTitle>Prompt système envoyé à Ollama</SectionTitle>
                  <TextField
      label="Prompt Ollama"
                    value={nlpCfg.prompt}
                    onChange={(e) => setNlp({ prompt: e.target.value })}
                    multiline
        minRows={7}
                    fullWidth ?? sx={{ "& .MuiInputBase-root": { fontSize: 12.5, fontFamily: "monospace", lineHeight: 1.7 } }}
                  />
                  <Card elevation={0} sx={{ borderRadius: 3, bgcolor: "#F8FAFC", border: "1px solid #E5E7EB" }}>
                    <CardContent sx={{ p: 1.5 }}>
                      <Typography sx={{ fontSize: 12, color: "#64748B", lineHeight: 1.6 }}>
                        Ce prompt est envoyé à <strong>Ollama</strong> pour chaque batch d'analyse NLP. Modifiez-le pour affiner la détection de signaux commerciaux.
                      </Typography>
                    </CardContent>
                  </Card>
                </>
              )}

            </Box>

            {/* Footer */}
            <Box sx={{ p: 2.5, borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "flex-end", gap: 1.2, bgcolor: "rgba(255,255,255,0.9)", backdropFilter: "blur(12px)" }}>
              <Button onClick={() => setSelected(null)} sx={{ borderRadius: 3, fontWeight: 850 }}>Annuler</Button>
              <Button variant="contained" onClick={save} sx={{ borderRadius: 3, fontWeight: 900, background: "linear-gradient(135deg,#0891B2,#6254E8)", boxShadow: "0 14px 30px rgba(8,145,178,0.25)" }}>
                Sauvegarder
              </Button>
            </Box>
          </Box>
        )}
      </Drawer>
    </Box>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 900, color: "#0F172A", textTransform: "uppercase", letterSpacing: "0.06em" }}>{children}</Typography>
      <Divider sx={{ mt: 0.5 }} />
    </Box>
  );
}
