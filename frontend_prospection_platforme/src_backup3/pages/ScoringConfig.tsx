import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import TuneIcon from "@mui/icons-material/Tune";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import HistoryIcon from "@mui/icons-material/History";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";

import { scoringService } from "../services/scoring.service";
import type {
  ScoringConfig,
  ScoringDimension,
  ScoringPreviewResponse,
  ScoringVersionItem,
} from "../types/Scoring";

import ScoringOverview from "./scoring/ScoringOverview";
import ScoringDimensions from "./scoring/ScoringDimensions";
import ScoringRules from "./scoring/ScoringRules";
import ScoringVersions from "./scoring/ScoringVersions";
import ScoringPreview from "./scoring/ScoringPreview";
import ScoringActivation from "./scoring/ScoringActivation";

const PRIMARY = "#6254E8";
const BG = "#F5F7FB";
const SIDEBAR_W = 232;

type SectionKey = "overview" | "dimensions" | "rules" | "versions" | "preview" | "activation";

const SECTIONS: { key: SectionKey; label: string; icon: React.ReactNode; badge?: string }[] = [
  { key: "overview", label: "Overview", icon: <DashboardOutlinedIcon sx={{ fontSize: 18 }} /> },
  { key: "dimensions", label: "Dimensions", icon: <TuneIcon sx={{ fontSize: 18 }} /> },
  { key: "rules", label: "Criteria & Rules", icon: <AccountTreeOutlinedIcon sx={{ fontSize: 18 }} /> },
  { key: "versions", label: "Version History", icon: <HistoryIcon sx={{ fontSize: 18 }} /> },
  { key: "preview", label: "Preview Simulation", icon: <PlayCircleOutlineIcon sx={{ fontSize: 18 }} /> },
  { key: "activation", label: "Activation Center", icon: <RocketLaunchIcon sx={{ fontSize: 18 }} />, badge: "âš¡" },
];

function cloneDimensions(dimensions: ScoringDimension[]): ScoringDimension[] {
  return JSON.parse(JSON.stringify(dimensions));
}

export default function ScoringConfig() {
  const [activeSection, setActiveSection] = useState<SectionKey>("overview");
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<ScoringConfig | null>(null);
  const [editableDimensions, setEditableDimensions] = useState<ScoringDimension[]>([]);
  const [versions, setVersions] = useState<ScoringVersionItem[]>([]);
  const [previewCompanyId, setPreviewCompanyId] = useState("");
  const [previewVersion, setPreviewVersion] = useState<number | "">("");
  const [preview, setPreview] = useState<ScoringPreviewResponse | null>(null);
  const [validatedPreviewVersion, setValidatedPreviewVersion] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const totalWeight = useMemo(
    () => editableDimensions.reduce((sum, d) => sum + Number(d.weight_pct || 0), 0),
    [editableDimensions]
  );
  const totalMaxPts = useMemo(
    () => editableDimensions.reduce((sum, d) => sum + Number(d.max_pts || 0), 0),
    [editableDimensions]
  );
  const isWeightValid = Math.abs(totalWeight - 100) < 0.001;

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [configRes, versionsRes] = await Promise.all([
        scoringService.getActiveConfig(),
        scoringService.getVersions(),
      ]);
      setConfig(configRes.config);
      setEditableDimensions(cloneDimensions(configRes.config.dimensions));
      setVersions(versionsRes.items);
      if (previewVersion === "") {
        setPreviewVersion(configRes.config.active_version);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load scoring configuration.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, []);

  async function loadVersion(version: number | "active") {
    setError(null);
    setLoading(true);
    try {
      const res =
        version === "active"
          ? await scoringService.getActiveConfig()
          : await scoringService.getVersion(version);
      setConfig(res.config);
      setEditableDimensions(cloneDimensions(res.config.dimensions));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load version.");
    } finally {
      setLoading(false);
    }
  }

  async function duplicateActive() {
    setDuplicating(true);
    setError(null);
    try {
      const res = await scoringService.duplicateActive({ activate: false });
      setSuccess(`Active config duplicated as draft v${res.new_version}.`);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to duplicate.");
    } finally {
      setDuplicating(false);
    }
  }

  async function saveDraft() {
    if (!isWeightValid) {
      setError(`Total weight must equal 100%. Current: ${totalWeight.toFixed(2)}%`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await scoringService.saveVersion({ activate: false, dimensions: editableDimensions });
      setSuccess(`Draft v${res.new_version} saved.`);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  }

  function resetPreviewValidation() {
    setValidatedPreviewVersion(null);
  }

  function handlePreviewCompanyIdChange(value: string) {
    setPreviewCompanyId(value);
    setPreview(null);
    resetPreviewValidation();
  }

  function handlePreviewVersionChange(value: number | "") {
    setPreviewVersion(value);
    setPreview(null);
    resetPreviewValidation();
  }

  function canActivateVersion(version: number) {
    return validatedPreviewVersion === version;
  }

  async function activateVersion(version: number) {
    if (!canActivateVersion(version)) {
      setError(`Run a successful Preview Simulation for version ${version} before activation.`);
      setActiveSection("preview");
      setPreviewVersion(version);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await scoringService.activateVersion(version);
      setSuccess(`Version ${res.active_version} activated.`);
      setPreview(null);
      setValidatedPreviewVersion(null);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to activate version.");
    } finally {
      setSaving(false);
    }
  }

  async function runPreview() {
    if (!previewCompanyId.trim()) { setError("Company ID is required."); return; }
    if (!previewVersion) { setError("Select a version to simulate."); return; }
    setPreviewing(true);
    setError(null);
    try {
      const res = await scoringService.preview({
        company_id: previewCompanyId.trim(),
        version: Number(previewVersion),
      });
      setPreview(res);
      setValidatedPreviewVersion(res.simulated_version);
      setSuccess(`Preview completed for version ${res.simulated_version}. Activation is now unlocked for this version.`);
    } catch (e) {
      setValidatedPreviewVersion(null);
      setError(e instanceof Error ? e.message : "Preview failed.");
    } finally {
      setPreviewing(false);
    }
  }

  function updateDimension(updated: ScoringDimension) {
    setEditableDimensions((prev) => prev.map((d) => (d.key === updated.key ? updated : d)));
  }

  if (loading && !config) {
    return (
      <Box sx={{ background: BG, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress sx={{ color: PRIMARY }} />
          <Typography sx={{ color: "#6B7280", fontWeight: 700 }}>Loading Gold Scoring Studio"¦</Typography>
        </Stack>
      </Box>
    );
  }

  function renderSection() {
    switch (activeSection) {
      case "overview":
        return (
          <ScoringOverview
      config={config}
            versions={versions}
            totalWeight={totalWeight}
            isWeightValid={isWeightValid}
            totalMaxPts={totalMaxPts}
            onDuplicate={duplicateActive}
            onNavigate={(s) => setActiveSection(s as SectionKey)}
            duplicating={duplicating}
          />
        );
      case "dimensions":
        return (
          <ScoringDimensions
      dimensions={editableDimensions}
            totalWeight={totalWeight}
            isWeightValid={isWeightValid}
            totalMaxPts={totalMaxPts}
            saving={saving}
            onDimensionChange={updateDimension}
            onSaveDraft={saveDraft}
          />
        );
      case "rules":
        return <ScoringRules dimensions={editableDimensions} onDimensionChange={updateDimension} />;
      case "versions":
        return (
          <ScoringVersions
      versions={versions}
            activeVersion={config?.active_version ?? null}
            duplicating={duplicating}
            saving={saving}
            onDuplicate={duplicateActive}
            onLoadVersion={loadVersion}
            validatedPreviewVersion={validatedPreviewVersion}
            onActivateVersion={activateVersion}
          />
        );
      case "preview":
        return (
          <ScoringPreview
      versions={versions}
            previewCompanyId={previewCompanyId}
            previewVersion={previewVersion}
            previewing={previewing}
            preview={preview}
            onCompanyIdChange={handlePreviewCompanyIdChange}
            onVersionChange={handlePreviewVersionChange}
            onRunPreview={runPreview}
          />
        );
      case "activation":
        return (
          <ScoringActivation
      versions={versions}
            activeVersion={config?.active_version ?? null}
            isWeightValid={isWeightValid}
            saving={saving}
            validatedPreviewVersion={validatedPreviewVersion}
            onActivateVersion={activateVersion}
          />
        );
      default:
        return null;
    }
  }

  const currentSection = SECTIONS.find((s) => s.key === activeSection);

  return (
    <Box sx={{ background: BG, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Hero */}
      <Box
      sx={{
          background: "linear-gradient(135deg, #6254E8 0%, #7C3AED 100%)",
          color: "#fff",
          px: { xs: 3, md: 4 },
          py: 2.5,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box sx={{ position: "absolute", right: -60, top: -60, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,0.07)", pointerEvents: "none" }} />
        <Box sx={{ position: "absolute", right: 80, bottom: -80, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.05)", pointerEvents: "none" }} />

        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} sx={{ position: "relative", zIndex: 1 }} spacing={1}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box sx={{ width: 40, height: 40, borderRadius: 2.5, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <AutoAwesomeIcon sx={{ fontSize: 20, color: "#FFD700" }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 950, lineHeight: 1, letterSpacing: "-0.5px" }}>
                Gold Scoring Studio
              </Typography>
              <Typography sx={{ fontSize: 13, color: "rgba(255,255,255,0.75)", mt: 0.3 }}>
                Strategic scoring configuration . v{config?.active_version ?? ""”"} active
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ px: 2, py: 0.7, borderRadius: 2, background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)" }}>
            <Typography sx={{ fontSize: 12, fontWeight: 800, color: "rgba(255,255,255,0.9)" }}>
              {currentSection?.label}
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Workspace */}
      <Box sx={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Sidebar */}
        <Box
      sx={{
            width: SIDEBAR_W,
            flexShrink: 0,
            background: "#fff",
            borderRight: "1px solid #EEEEEE",
            py: 2,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
          }}
        >
          <Typography sx={{ fontSize: 10, fontWeight: 800, color: "#C4C9D4", textTransform: "uppercase", letterSpacing: "0.8px", px: 2.5, mb: 1 }}>
            Navigation
          </Typography>

          <Stack spacing={0.4} sx={{ px: 1.5 }}>
            {SECTIONS.map((section) => {
              const isActive = section.key === activeSection;
              return (
                <Box
      key={section.key}
                  onClick={() => setActiveSection(section.key)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 1.5,
                    py: 1.1,
                    borderRadius: 2.5,
                    cursor: "pointer",
                    background: isActive ? `${PRIMARY}12` : "transparent",
                    color: isActive ? PRIMARY : "#6B7280",
                    transition: "all 0.15s",
                    position: "relative",
                    "&:hover": {
                      background: isActive ? `${PRIMARY}12` : "#F5F7FB",
                      color: isActive ? PRIMARY : "#374151",
                    },
                  }}
                >
                  {isActive && (
                    <Box sx={{ position: "absolute", left: 0, top: "20%", bottom: "20%", width: 3, borderRadius: "0 2px 2px 0", background: PRIMARY }} />
                  )}
                  <Box sx={{ color: "inherit", display: "flex" }}>{section.icon}</Box>
                  <Typography sx={{ fontSize: 13.5, fontWeight: isActive ? 800 : 500, color: "inherit", flex: 1 }}>
                    {section.label}
                  </Typography>
                  {section.badge && <Typography sx={{ fontSize: 12 }}>{section.badge}</Typography>}
                </Box>
              );
            })}
          </Stack>

          <Box sx={{ mt: "auto", px: 2, pb: 2, pt: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: 3, background: "#F5F7FB", border: "1px solid #EEEEEE" }}>
              <Typography sx={{ fontSize: 10, fontWeight: 800, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Active version
              </Typography>
              <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
                v{config?.active_version ?? ""”"}
              </Typography>
              <Typography sx={{ fontSize: 11, color: isWeightValid ? "#16A34A" : "#DC2626", fontWeight: 700 }}>
                {isWeightValid ? "âœ“ Config valid" : "âš  Invalid weights"}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Content */}
        <Box sx={{ flex: 1, overflowY: "auto", p: { xs: 2.5, md: 3.5 }, minWidth: 0 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 3 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
          {loading && config && (
            <Alert severity="info" sx={{ mb: 2.5, borderRadius: 3 }}>Reloading data"¦</Alert>
          )}
          {renderSection()}
        </Box>
      </Box>

      <Snackbar open={Boolean(success)} autoHideDuration={4000} onClose={() => setSuccess(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
        <Alert severity="success" onClose={() => setSuccess(null)} sx={{ borderRadius: 3 }}>
          {success}
        </Alert>
      </Snackbar>
    </Box>
  );
}

