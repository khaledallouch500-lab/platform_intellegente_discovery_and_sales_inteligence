// src/pages/PipelineMonitor.tsx — Pipeline Monitor · Confoline ?? import React from "react";
import { useNavigate } from "react-router-dom";
import { discoveryService } from "../services/discovery.service";
import type { Job, JobStatus, ScrapingPhase } from "../types/Job";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch { return iso; }
}

function formatDuration(s?: number): string {
  if (s == null) return "—";
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return r > 0 ? `${m}m ${r}s` : `${m}m`;
}

function extractDomain(url?: string): string {
  if (!url) return "—";
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url.replace(/https?:\/\//, "").split("/")[0]; }
}

function calcHealth(jobs: Job[]): { label: string; color: string; bg: string; pct: number } {
  if (!jobs.length) return { label: "No data", color: "#9CA3AF", bg: "#F3F4F6", pct: 0 };
  const done = jobs.filter(j => j.status === "DONE").length;
  const pct = Math.round((done / jobs.length) * 100);
  if (pct >= 80) return { label: "Healthy", color: "#059669", bg: "#ECFDF5", pct };
  if (pct >= 50) return { label: "Degraded", color: "#D97706", bg: "#FFFBEB", pct };
  return { label: "Critical", color: "#DC2626", bg: "#FEF2F2", pct };
}

function avgDuration(jobs: Job[]): string {
  const with_dur = jobs.filter(j => j.duration_s != null);
  if (!with_dur.length) return "—";
  const avg = with_dur.reduce((a, j) => a + (j.duration_s ?? 0), 0) / with_dur.length;
  return formatDuration(avg);
}

function successRate(jobs: Job[]): string {
  if (!jobs.length) return "—";
  const done = jobs.filter(j => j.status === "DONE").length;
  return `${Math.round((done / jobs.length) * 100)}%`;
}

// ─────────────────────────────────────────────
// Status configs
// ─────────────────────────────────────────────

const JOB_STATUS: Record<JobStatus, { label: string; dot: string; bg: string; text: string; border: string }> = {
  DONE:    { label: "Completed",  dot: "#10B981", bg: "#ECFDF5", text: "#065F46", border: "#A7F3D0" },
  FAILED:  { label: "Failed",     dot: "#EF4444", bg: "#FEF2F2", text: "#991B1B", border: "#FECACA" },
  RUNNING: { label: "Running",    dot: "#6254E8", bg: "#EDE9FE", text: "#4338CA", border: "#C4B5FD" },
  PENDING: { label: "Pending",    dot: "#F59E0B", bg: "#FFFBEB", text: "#92400E", border: "#FDE68A" },
};

const PHASE_STATUS: Record<string, { icon: string; color: string; bg: string }> = {
  done:    { icon: "✓", color: "#059669", bg: "#ECFDF5" },
  running: { icon: "⟳", color: "#6254E8", bg: "#EDE9FE" },
  failed:  { icon: "✕", color: "#DC2626", bg: "#FEF2F2" },
  error:   { icon: "✕", color: "#DC2626", bg: "#FEF2F2" },
  skipped: { icon: "→", color: "#9CA3AF", bg: "#F9FAFB" },
  pending: { icon: "○", color: "#D1D5DB", bg: "#F9FAFB" },
};

function getJobStatus(s: string) { return JOB_STATUS[s as JobStatus]  JOB_STATUS.PENDING; }
function getPhaseStatus(s: string) { return PHASE_STATUS[s]  PHASE_STATUS.pending; }

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function KpiCard({ icon, label, value, sub, accent, delay = 0 }: {
  icon: string; label: string; value: string | number; sub?: string; accent?: string; delay?: number;
}) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16, padding: "20px 22px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(98,84,232,0.06)",
      border: "1px solid #EDE9FE", flex: "1 1 150px", minWidth: 140,
      animation: `fadeInUp 0.4s ease ${delay}ms both`,
    }}>
      <div style={{ fontSize: 20, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: accent ?? "#111827", letterSpacing: "-0.5px", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 3, fontWeight: 500 }}>{sub}</div>}
      <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 6 }}>{label}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = getJobStatus(status);
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}`,
      borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot, display: "inline-block",
        ...(status === "RUNNING" ? { animation: "pulse 1.4s ease-in-out infinite" } : {}),
      }} />
      {cfg.label}
    </span>
  );
}

function PhaseStepper({ phases }: { phases: ScrapingPhase[] }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, flexWrap: "nowrap", overflowX: "auto", padding: "4px 0" }}>
      {phases.map((ph, i) => {
        const ps = getPhaseStatus(ph.status);
        const isLast = i === phases.length - 1;
        return (
          <React.Fragment key={ph.phase ?? i}>
            <div title={`${ph.name}${ph.duration_s != null ? ` · ${formatDuration(ph.duration_s)}` : ""}${ph.error ? ` · ${ph.error}` : ""}`}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minWidth: 56 }}>
              <div style={{
                width: 26, height: 26, borderRadius: "50%",
                background: ps.bg, color: ps.color,
                border: `2px solid ${ps.color}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 800,
                ...(ph.status === "running" ? { animation: "pulse 1.4s ease-in-out infinite" } : {}),
              }}>
                {ps.icon}
              </div>
              <div style={{ fontSize: 9, color: "#9CA3AF", fontWeight: 600, textAlign: "center", maxWidth: 52, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {ph.name}
              </div>
            </div>
            {!isLast && (
              <div style={{ flex: 1, minWidth: 12, height: 2, background: ph.status === "done" ? "#A7F3D0" : "#E5E7EB", margin: "0 2px", marginBottom: 14 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", border: "1px solid #EDE9FE", marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: "#F1F5F9" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ width: "45%", height: 14, borderRadius: 6, background: "#F1F5F9" }} />
          <div style={{ width: "30%", height: 11, borderRadius: 6, background: "#F8FAFC" }} />
        </div>
        <div style={{ width: 80, height: 26, borderRadius: 20, background: "#F1F5F9" }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Selected Job Detail Panel
// ─────────────────────────────────────────────

function JobDetailPanel({ job, onClose, onReport }: { job: Job; onClose: () => void; onReport: (j: Job) => void }) {
  const cfg = getJobStatus(job.status);
  return (
    <div style={{
      position: "fixed", right: 0, top: 0, bottom: 0, width: 420,
      background: "#fff", borderLeft: "1px solid #EDE9FE",
      boxShadow: "-8px 0 40px rgba(98,84,232,0.12)",
      zIndex: 100, overflowY: "auto", display: "flex", flexDirection: "column",
      animation: "slideIn 0.2s ease",
    }}>
      <style>{`@keyframes slideIn { from { transform: translateX(40px); opacity:0 } to { transform: translateX(0); opacity:1 } }`}</style>

      {/* Header */}
      <div style={{
        padding: "20px 24px", borderBottom: "1px solid #F3F4F6",
        background: "linear-gradient(135deg,#F8F7FF,#EDE9FE)", flexShrink: 0,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Job Details</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#111827" }}>{extractDomain(job.url)}</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#9CA3AF", padding: 4 }}>✕</button>
        </div>
        <div style={{ marginTop: 10 }}><StatusBadge status={job.status} /></div>
      </div>

      <div style={{ padding: "20px 24px", flex: 1 }}>
        {/* Meta */}
        {[
          ["Job ID", job.id ?? "—"],
          ["URL", job.url ?? "—"],
          ["Company", job.result?.company ?? "—"],
          ["Industry", job.result?.industry ?? "—"],
          ["Country", job.result?.country ?? "—"],
          ["Launched", formatDate(job.created_at)],
          ["Finished", formatDate(job.finished_at)],
          ["Duration", formatDuration(job.duration_s)],
          ["Score", job.result?.score != null ? String(job.result.score) : "—"],
          ["Completeness", job.result?.completeness != null ? `${job.result.completeness}%` : "—"],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F9FAFB" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#9CA3AF" }}>{k}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#374151", maxWidth: 220, textAlign: "right", wordBreak: "break-all" }}>{v}</span>
          </div>
        ))}

        {/* Error */}
        {job.error && (
          <div style={{ marginTop: 16, background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, padding: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#991B1B", marginBottom: 4 }}>Pipeline Error</div>
            <div style={{ fontSize: 12, color: "#991B1B", wordBreak: "break-word" }}>{job.error}</div>
          </div>
        )}

        {/* Phases */}
        {job.phases && job.phases.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 12 }}>Pipeline Phases</div>
            {job.phases.map((ph, i) => {
              const ps = getPhaseStatus(ph.status);
              return (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: "50%", flexShrink: 0, marginTop: 1,
                    background: ps.bg, color: ps.color, border: `2px solid ${ps.color}`,
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800,
                  }}>{ps.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>{ph.name}</div>
                    <div style={{ fontSize: 11, color: "#9CA3AF" }}>
                      {ph.duration_s != null ? formatDuration(ph.duration_s) : "—"}
                      {ph.error && <span style={{ color: "#DC2626", marginLeft: 6 }}>{ph.error}</span>}
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: ps.color, background: ps.bg, padding: "2px 8px", borderRadius: 10 }}>
                    {ph.status.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div style={{ padding: "16px 24px", borderTop: "1px solid #F3F4F6", flexShrink: 0, display: "flex", gap: 10 }}>
        {(job.result?.company_id || job.result?.company) && job.status === "DONE" && (
          <button onClick={() => onReport(job)} style={{
            flex: 1, padding: "10px", borderRadius: 10, border: "none",
            background: "linear-gradient(135deg,#6254E8,#8B7CF6)",
            color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>
            📊 Open Report
          </button>
        )}
        <button onClick={onClose} style={{
          flex: 1, padding: "10px", borderRadius: 10, border: "1.5px solid #E5E7EB",
          background: "#fff", color: "#374151", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>
          Close
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export default function PipelineMonitor() {
  const navigate = useNavigate();
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedJob, setSelectedJob] = React.useState<Job | null>(null);
  const [filter, setFilter] = React.useState<"ALL" | JobStatus>("ALL");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await discoveryService.listJobs({ limit: 100 });
      setJobs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load pipeline jobs.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  // Auto-refresh for running jobs
  React.useEffect(() => {
    const hasRunning = jobs.some(j => j.status === "RUNNING" || j.status === "PENDING");
    if (!hasRunning) return;
    const timer = setInterval(load, 10_000);
    return () => clearInterval(timer);
  }, [jobs, load]);

  // ── Derived ───────────────────────────────
  const total = jobs.length;
  const running = jobs.filter(j => j.status === "RUNNING").length;
  const pending = jobs.filter(j => j.status === "PENDING").length;
  const done = jobs.filter(j => j.status === "DONE").length;
  const failed = jobs.filter(j => j.status === "FAILED").length;
  const health = calcHealth(jobs);

  const activeJobs = jobs.filter(j => j.status === "RUNNING" || j.status === "PENDING");
  const failedJobs = jobs.filter(j => j.status === "FAILED");

  const withDuration = jobs.filter(j => j.duration_s != null);
  const fastest = withDuration.length ? withDuration.reduce((a, b) => (a.duration_s ?? 0) < (b.duration_s ?? 0) ? a : b) : null;
  const slowest = withDuration.length ? withDuration.reduce((a, b) => (a.duration_s ?? 0) > (b.duration_s ?? 0) ? a : b) : null;

  const filteredJobs = filter === "ALL" ? jobs : jobs.filter(j => j.status === filter);

  const reportUrl = (job: Job): string => {
    if (job.result?.company_id) return `/company/${job.result.company_id}/report`;
    if (job.result?.company) return `/company/report?name=${encodeURIComponent(job.result.company)}`;
    return "/reports";
  };

  // Status distribution for pill chart
  const statusGroups = [
    { label: "Completed", count: done, color: "#10B981", bg: "#ECFDF5" },
    { label: "Running", count: running, color: "#6254E8", bg: "#EDE9FE" },
    { label: "Pending", count: pending, color: "#F59E0B", bg: "#FFFBEB" },
    { label: "Failed", count: failed, color: "#EF4444", bg: "#FEF2F2" },
  ];

  // ─────────────────────────────────────────────
  return (
    <div className="cf-pipeline-monitor-page" style={{ background: "#F7F7FB", minHeight: "100vh", fontFamily: "'DM Sans', 'Instrument Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .pm-row { transition: background 0.12s ease; cursor: pointer; }
        .pm-row:hover { background: #F8F7FF !important; }
        .pm-btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 20px rgba(98,84,232,0.35) !important; }
        .pm-ghost:hover { background: #F3F4F6 !important; }
        .pm-report-btn { transition: all 0.15s ease; }
        .pm-report-btn:hover { background: #6254E8 !important; color: #fff !important; }
      `}</style>

      <div style={{ maxWidth: 1260, margin: "0 auto", padding: "32px 24px 80px" }}>

        {/* ── HERO ────────────────────────────────── */}
        <div style={{
          background: "linear-gradient(135deg, #4F46E5 0%, #6254E8 40%, #8B7CF6 100%)",
          borderRadius: 24, padding: "40px 48px", marginBottom: 28,
          position: "relative", overflow: "hidden",
          boxShadow: "0 8px 40px rgba(98,84,232,0.3)",
        }}>
          <div style={{ position: "absolute", top: -50, right: -30, width: 240, height: 240, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
          <div style={{ position: "absolute", bottom: -40, right: 160, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 20, position: "relative" }}>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.15)", borderRadius: 20, padding: "4px 14px", marginBottom: 14 }}>
                <span style={{ fontSize: 13 }}>⚡</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", letterSpacing: "0.06em" }}>PIPELINE MONITOR</span>
              </div>
              <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900, color: "#fff", letterSpacing: "-0.5px", lineHeight: 1.1 }}>
                Pipeline Monitor
              </h1>
              <p style={{ margin: "10px 0 0", fontSize: 14, color: "rgba(255,255,255,0.72)", maxWidth: 500, lineHeight: 1.6 }}>
                Monitor scraping, processing, scoring and report generation across discovery jobs.
              </p>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="pm-btn-primary" onClick={() => navigate("/new-discovery")} style={{
                background: "#fff", color: "#6254E8", border: "none", borderRadius: 10,
                padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 2px 12px rgba(0,0,0,0.15)", transition: "all 0.15s",
              }}>
                ✦ Launch Discovery
              </button>
              <button className="pm-ghost" onClick={() => navigate("/history")} style={{
                background: "rgba(255,255,255,0.15)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.28)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>
                View History
              </button>
              <button className="pm-ghost" onClick={() => navigate("/reports")} style={{
                background: "rgba(255,255,255,0.12)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.22)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>
                Reports
              </button>
            </div>
          </div>

          {/* Hero health stats */}
          {!loading && !error && jobs.length > 0 && (
            <div style={{ display: "flex", gap: 28, marginTop: 28, alignItems: "center", flexWrap: "wrap" }}>
              {[
                { label: "Running", val: running },
                { label: "Completed", val: done },
                { label: "Failed", val: failed },
                { label: "Avg Time", val: avgDuration(jobs) },
              ].map(({ label, val }) => (
                <div key={label} style={{ color: "#fff" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2, fontWeight: 500 }}>{label}</div>
                </div>
              ))}
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8,
                background: health.bg, borderRadius: 20, padding: "6px 14px" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: health.color }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: health.color }}>{health.label} · {health.pct}%</span>
              </div>
            </div>
          )}
        </div>

        {/* ── KPI CARDS ───────────────────────────── */}
        {!loading && !error && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
            <KpiCard icon="📋" label="Total Jobs" value={total} delay={0} />
            <KpiCard icon="✅" label="Completed" value={done} accent="#059669" delay={60} />
            <KpiCard icon="⚡" label="Running" value={running} accent="#6254E8" delay={120} />
            <KpiCard icon="⏳" label="Pending" value={pending} accent="#D97706" delay={180} />
            <KpiCard icon="❌" label="Failed" value={failed} accent="#DC2626" delay={240} />
            <KpiCard icon="🎯" label="Success Rate" value={successRate(jobs)} accent="#6254E8" delay={300} />
            <KpiCard icon="⏱" label="Avg Duration" value={avgDuration(jobs)} delay={360} />
            <KpiCard icon="🏥" label="Pipeline Health" value={`${health.pct}%`} sub={health.label} accent={health.color} delay={420} />
          </div>
        )}

        {/* ── LOADING ─────────────────────────────── */}
        {loading && (
          <div>
            {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
            <div style={{ textAlign: "center", padding: 16, fontSize: 13, color: "#9CA3AF", fontWeight: 500 }}>
              Loading pipeline monitor…
            </div>
          </div>
        )}

        {/* ── ERROR ───────────────────────────────── */}
        {!loading && error && (
          <div style={{
            background: "#fff", borderRadius: 20, padding: "60px 24px", textAlign: "center",
            boxShadow: "0 2px 12px rgba(0,0,0,0.05)", border: "1px solid #EDE9FE",
          }}>
            <div style={{ fontSize: 40, marginBottom: 14 }}>⚠️</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#DC2626", marginBottom: 6 }}>Pipeline connection failed</div>
            <div style={{ fontSize: 13, color: "#6B7280", marginBottom: 24, maxWidth: 360, margin: "0 auto 24px" }}>{error}</div>
            <button onClick={load} style={{
              background: "#6254E8", color: "#fff", border: "none", borderRadius: 10,
              padding: "10px 28px", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}>↺ Retry</button>
          </div>
        )}

        {/* ── GLOBAL EMPTY ────────────────────────── */}
        {!loading && !error && jobs.length === 0 && (
          <div style={{
            background: "#fff", borderRadius: 20, padding: "80px 24px", textAlign: "center",
            boxShadow: "0 2px 12px rgba(0,0,0,0.05)", border: "1px solid #EDE9FE",
          }}>
            <div style={{
              width: 88, height: 88, borderRadius: 26, margin: "0 auto 20px",
              background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40,
            }}>⚡</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#111827", marginBottom: 10 }}>No pipeline jobs yet</div>
            <div style={{ fontSize: 14, color: "#6B7280", maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.6 }}>
              Launch your first discovery to start monitoring scraping, scoring and report generation.
            </div>
            <button onClick={() => navigate("/new-discovery")} style={{
              background: "linear-gradient(135deg,#6254E8,#8B7CF6)",
              color: "#fff", border: "none", borderRadius: 12,
              padding: "12px 32px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              boxShadow: "0 4px 16px rgba(98,84,232,0.3)",
            }}>
              ✦ Launch New Discovery
            </button>
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <>
            {/* ── STATUS DISTRIBUTION ─────────────── */}
            <div style={{
              background: "#fff", borderRadius: 20, padding: "24px 28px", marginBottom: 20,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
              border: "1px solid #EDE9FE",
            }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#111827", marginBottom: 16 }}>Pipeline Status Distribution</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {statusGroups.map(({ label, count, color, bg }) => {
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={label} onClick={() => setFilter(label === "Completed" ? "DONE" : label.toUpperCase() as JobStatus)}
                      style={{ flex: "1 1 120px", background: bg, borderRadius: 14, padding: "14px 18px", cursor: "pointer", transition: "opacity 0.15s" }}>
                      <div style={{ fontSize: 22, fontWeight: 900, color }}>{count}</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color, opacity: 0.8, marginTop: 2 }}>{label}</div>
                      <div style={{ marginTop: 10, height: 4, borderRadius: 4, background: `${color}30` }}>
                        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 4, background: color, transition: "width 0.6s ease" }} />
                      </div>
                      <div style={{ fontSize: 10, color, fontWeight: 600, marginTop: 4 }}>{pct}%</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── LIVE / ACTIVE JOBS ──────────────── */}
            <div style={{
              background: "#fff", borderRadius: 20, padding: "24px 28px", marginBottom: 20,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
              border: "1px solid #EDE9FE",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#111827" }}>
                    Active Jobs
                    {activeJobs.length > 0 && (
                      <span style={{ marginLeft: 8, background: "#EDE9FE", color: "#6254E8", borderRadius: 10, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>
                        {activeJobs.length} live
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 2 }}>Jobs currently running or queued</div>
                </div>
                <button className="pm-ghost" onClick={load} style={{
                  background: "#fff", border: "1.5px solid #E5E7EB", borderRadius: 8,
                  padding: "7px 14px", fontSize: 12, fontWeight: 700, color: "#374151", cursor: "pointer",
                }}>↻ Refresh</button>
              </div>

              {activeJobs.length === 0 ? (
                <div style={{ textAlign: "center", padding: "32px 16px", color: "#9CA3AF" }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>😴</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>No active pipeline jobs</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>All jobs are idle</div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {activeJobs.map(job => (
                    <div key={job.id} onClick={() => setSelectedJob(job)} style={{
                      background: "linear-gradient(135deg,#FAFBFF,#F5F3FF)",
                      border: "1.5px solid #C4B5FD", borderRadius: 14, padding: "16px 20px", cursor: "pointer",
                      transition: "box-shadow 0.15s",
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{
                            width: 38, height: 38, borderRadius: 11, flexShrink: 0,
                            background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
                            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
                          }}>🌐</div>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#4338CA" }}>{extractDomain(job.url)}</div>
                            <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2 }}>
                              Launched {formatDate(job.created_at)}
                              {job.duration_s != null && ` · ${formatDuration(job.duration_s)}`}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={job.status} />
                      </div>

                      {/* Phase stepper if available */}
                      {job.phases && job.phases.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                          <PhaseStepper phases={job.phases} />
                        </div>
                      )}
                      {(!job.phases || job.phases.length === 0) && (
                        <div style={{ marginTop: 12, fontSize: 11, color: "#9CA3AF", fontStyle: "italic" }}>
                          Phase details not yet available from backend
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── PIPELINE ERRORS ─────────────────── */}
            <div style={{
              background: "#fff", borderRadius: 20, padding: "24px 28px", marginBottom: 20,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
              border: "1px solid #EDE9FE",
            }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#111827", marginBottom: 16 }}>Pipeline Errors</div>

              {failedJobs.length === 0 ? (
                <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#ECFDF5", borderRadius: 14, padding: "16px 20px", border: "1px solid #A7F3D0" }}>
                  <span style={{ fontSize: 22 }}>✅</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#065F46" }}>No pipeline errors detected</div>
                    <div style={{ fontSize: 12, color: "#059669", marginTop: 2 }}>All completed jobs ran successfully</div>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {failedJobs.map(job => {
                    const failedPhase = job.phases?.find(p => p.status === "failed");
                    return (
                      <div key={job.id} onClick={() => setSelectedJob(job)} style={{
                        background: "#FEF2F2", border: "1.5px solid #FECACA", borderRadius: 14,
                        padding: "14px 18px", cursor: "pointer",
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ fontSize: 18 }}>💥</span>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 800, color: "#991B1B" }}>{extractDomain(job.url)}</div>
                              <div style={{ fontSize: 11, color: "#B91C1C", marginTop: 2 }}>
                                {formatDate(job.created_at)}
                                {job.duration_s != null && ` · ${formatDuration(job.duration_s)} before failure`}
                              </div>
                            </div>
                          </div>
                          {failedPhase && (
                            <span style={{ fontSize: 11, fontWeight: 700, background: "#FEE2E2", color: "#991B1B", borderRadius: 8, padding: "3px 10px", border: "1px solid #FECACA" }}>
                              Failed at: {failedPhase.name}
                            </span>
                          )}
                        </div>
                        {job.error && (
                          <div style={{ marginTop: 10, fontSize: 12, color: "#991B1B", background: "rgba(255,255,255,0.6)", borderRadius: 8, padding: "8px 12px", wordBreak: "break-word" }}>
                            {job.error}
                          </div>
                        )}
                        <div style={{ marginTop: 8, fontSize: 11, color: "#DC2626", fontWeight: 600 }}>
                          → Click to view full details
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── EXECUTION TIME ANALYTICS ────────── */}
            {withDuration.length > 0 && (
              <div style={{
                background: "#fff", borderRadius: 20, padding: "24px 28px", marginBottom: 20,
                boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
                border: "1px solid #EDE9FE",
              }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#111827", marginBottom: 16 }}>Execution Time Analytics</div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
                  {[
                    { label: "Average", value: avgDuration(jobs), icon: "⏱", color: "#6254E8" },
                    { label: "Fastest", value: fastest ? formatDuration(fastest.duration_s) : "—", icon: "🚀", color: "#059669", sub: fastest ? extractDomain(fastest.url) : undefined },
                    { label: "Slowest", value: slowest ? formatDuration(slowest.duration_s) : "—", icon: "🐢", color: "#D97706", sub: slowest ? extractDomain(slowest.url) : undefined },
                  ].map(({ label, value, icon, color, sub }) => (
                    <div key={label} style={{
                      flex: "1 1 140px", background: "#FAFBFF", borderRadius: 14,
                      padding: "16px 20px", border: "1px solid #EDE9FE",
                    }}>
                      <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
                      <div style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
                      {sub && <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 3 }}>{sub}</div>}
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 6 }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Duration bar chart */}
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10 }}>
                    Recent jobs · execution time
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {[...jobs].filter(j => j.duration_s != null).slice(0, 8).map(job => {
                      const maxDur = slowest?.duration_s ?? 1;
                      const pct = Math.max(4, Math.round(((job.duration_s ?? 0) / maxDur) * 100));
                      const cfg = getJobStatus(job.status);
                      return (
                        <div key={job.id} style={{ display: "flex", alignItems: "center", gap: 12 }} onClick={() => setSelectedJob(job)}>
                          <div style={{ width: 130, fontSize: 11, fontWeight: 600, color: "#374151", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0 }}>
                            {extractDomain(job.url)}
                          </div>
                          <div style={{ flex: 1, height: 8, background: "#F3F4F6", borderRadius: 4, overflow: "hidden", cursor: "pointer" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: cfg.dot, borderRadius: 4, transition: "width 0.5s ease" }} />
                          </div>
                          <div style={{ width: 44, fontSize: 11, fontWeight: 700, color: "#6B7280", textAlign: "right", flexShrink: 0 }}>
                            {formatDuration(job.duration_s)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── ALL JOBS TABLE ──────────────────── */}
            <div style={{
              background: "#fff", borderRadius: 20, overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
              border: "1px solid #EDE9FE",
            }}>
              {/* Table toolbar */}
              <div style={{
                padding: "18px 24px 14px", borderBottom: "1px solid #F3F4F6",
                display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10,
              }}>
                <div>
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#111827" }}>All Jobs</span>
                  <span style={{ marginLeft: 8, fontSize: 12, color: "#9CA3AF" }}>{filteredJobs.length} jobs</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(["ALL", "RUNNING", "DONE", "FAILED", "PENDING"] as const).map(s => (
                    <button key={s} onClick={() => setFilter(s)} style={{
                      padding: "6px 12px", borderRadius: 18, fontSize: 11, fontWeight: 700,
                      border: `1.5px solid ${filter === s ? "#6254E8" : "#E5E7EB"}`,
                      background: filter === s ? "#6254E8" : "#fff",
                      color: filter === s ? "#fff" : "#6B7280", cursor: "pointer",
                    }}>
                      {s === "ALL" ? "All" : s === "DONE" ? "Completed" : s === "RUNNING" ? "Running" : s === "FAILED" ? "Failed" : "Pending"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table header */}
              <div style={{
                display: "grid", gridTemplateColumns: "2fr 1.2fr 110px 100px 80px 80px 140px",
                padding: "10px 24px", background: "#FAFBFF", borderBottom: "1px solid #F3F4F6",
              }}>
                {["URL", "Company", "Status", "Phase", "Duration", "Score", "Actions"].map(h => (
                  <div key={h} style={{ fontSize: 10, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</div>
                ))}
              </div>

              {/* Rows */}
              {filteredJobs.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 16px", color: "#9CA3AF" }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>No jobs match this filter</div>
                </div>
              ) : (
                filteredJobs.map((job, idx) => {
                  const currentPhase = job.phases?.find(p => p.status === "running") ?? job.phases?.find(p => p.status === "failed");
                  const rUrl = job.status === "DONE" ? reportUrl(job) : null;

                  return (
                    <div key={job.id} className="pm-row"
                      onClick={() => setSelectedJob(job)}
                      style={{
                        display: "grid", gridTemplateColumns: "2fr 1.2fr 110px 100px 80px 80px 140px",
                        padding: "14px 24px", alignItems: "center",
                        borderBottom: idx < filteredJobs.length - 1 ? "1px solid #F3F4F6" : "none",
                        background: "#fff",
                      }}
                    >
                      {/* URL */}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {extractDomain(job.url)}
                        </div>
                        <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 1 }}>{formatDate(job.created_at)}</div>
                        {job.status === "FAILED" && job.error && (
                          <div style={{ fontSize: 10, color: "#991B1B", marginTop: 3, background: "#FEF2F2", borderRadius: 4, padding: "2px 6px", display: "inline-block", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {job.error}
                          </div>
                        )}
                      </div>

                      {/* Company */}
                      <div>
                        {job.result?.company ? (
                          <span style={{ fontSize: 11, fontWeight: 700, background: "#EDE9FE", color: "#4338CA", borderRadius: 16, padding: "3px 10px", border: "1px solid #C4B5FD" }}>
                            {job.result.company}
                          </span>
                        ) : <span style={{ color: "#D1D5DB", fontSize: 13 }}>—</span>}
                      </div>

                      {/* Status */}
                      <div><StatusBadge status={job.status} /></div>

                      {/* Current phase */}
                      <div style={{ fontSize: 11, color: "#6B7280", fontWeight: 600 }}>
                        {currentPhase ? (
                          <span style={{ color: currentPhase.status === "failed" ? "#DC2626" : "#6254E8" }}>
                            {currentPhase.name}
                          </span>
                        ) : job.phases && job.phases.length > 0 ? (
                          <span style={{ color: "#9CA3AF" }}>
                            {job.status === "DONE" ? "Done" : "—"}
                          </span>
                        ) : <span style={{ color: "#D1D5DB" }}>—</span>}
                      </div>

                      {/* Duration */}
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{formatDuration(job.duration_s)}</div>

                      {/* Score */}
                      <div>
                        {job.result?.score != null
                          ? <span style={{ fontSize: 14, fontWeight: 800, color: "#6254E8" }}>{job.result.score}</span>
                          : <span style={{ color: "#D1D5DB", fontSize: 13 }}>—</span>}
                      </div>

                      {/* Actions */}
                      <div style={{ display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
                        {rUrl ? (
                          <button className="pm-report-btn" onClick={() => navigate(rUrl)} style={{
                            padding: "6px 12px", borderRadius: 8, border: "1.5px solid #6254E8",
                            background: "#fff", color: "#6254E8", fontSize: 11, fontWeight: 700,
                            cursor: "pointer", whiteSpace: "nowrap",
                          }}>
                            📊 Report
                          </button>
                        ) : job.status === "RUNNING" ? (
                          <span style={{ fontSize: 11, color: "#6254E8", fontWeight: 600, animation: "pulse 1.5s infinite" }}>Running…</span>
                        ) : <span style={{ fontSize: 11, color: "#D1D5DB" }}>—</span>}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Footer */}
              <div style={{
                padding: "12px 24px", background: "#FAFBFF", borderTop: "1px solid #F3F4F6",
                display: "flex", justifyContent: "space-between", alignItems: "center",
              }}>
                <span style={{ fontSize: 12, color: "#9CA3AF" }}>{filteredJobs.length} of {total} jobs</span>
                <div style={{ display: "flex", gap: 16 }}>
                  <button onClick={() => navigate("/history")} style={{ background: "none", border: "none", color: "#6254E8", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    View Full History →
                  </button>
                  <button onClick={() => navigate("/new-discovery")} style={{ background: "none", border: "none", color: "#6254E8", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    ✦ Launch Discovery →
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── DETAIL PANEL ────────────────────────── */}
      {selectedJob && (
        <>
          <div onClick={() => setSelectedJob(null)} style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.2)", zIndex: 99,
          }} />
          <JobDetailPanel
      job={selectedJob}
            onClose={() => setSelectedJob(null)}
            onReport={(j) => navigate(reportUrl(j))}
          />
        </>
      )}
    </div>
  );
}
