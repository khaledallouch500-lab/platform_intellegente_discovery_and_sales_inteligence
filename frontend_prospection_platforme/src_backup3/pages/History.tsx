// src/pages/History.tsx "” Historique des Discoveries . Ultra-premium SaaS B2B ?? import React from "react";
import { useNavigate } from "react-router-dom";
import { discoveryService } from "../services/discovery.service";
import type { Job, JobStatus } from "../types/Job";

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Helpers
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function formatDate(iso?: string): string {
  if (!iso) return ""”";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDuration(s?: number): string {
  if (s == null) return ""”";
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

function avgDuration(jobs: Job[]): string {
  const done = jobs.filter(j => j.duration_s != null);
  if (!done.length) return ""”";
  const avg = done.reduce((acc, j) => acc + (j.duration_s ?? 0), 0) / done.length;
  return formatDuration(avg);
}

function lastDiscoveryDate(jobs: Job[]): string {
  if (!jobs.length) return ""”";
  const sorted = [...jobs].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return formatDate(sorted[0].created_at);
}

function extractDomain(url?: string): string {
  if (!url) return ""”";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/https?:\/\//, "").split("/")[0];
  }
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Statut config
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const STATUS: Record<JobStatus, { label: string; dot: string; bg: string; text: string; border: string }> = {
  DONE:    { label: "Terminé",  dot: "#10B981", bg: "#ECFDF5", text: "#065F46", border: "#A7F3D0" },
  FAILED:  { label: "Échoué",     dot: "#EF4444", bg: "#FEF2F2", text: "#991B1B", border: "#FECACA" },
  RUNNING: { label: "En cours",    dot: "#6254E8", bg: "#EDE9FE", text: "#4338CA", border: "#C4B5FD" },
  PENDING: { label: "En attente",    dot: "#F59E0B", bg: "#FFFBEB", text: "#92400E", border: "#FDE68A" },
};

function getStatut(s: string) {
  return STATUS[s as JobStatus]  STATUS.PENDING;
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Filter/sort types
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type FilterStatut = "ALL" | JobStatus;
type SortKey = "latest" | "oldest" | "duration" | "status";

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Sub-components
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function KpiCard({ icon, label, value, accent }: { icon: string; label: string; value: string | number; accent?: string }) {
  return (
    <div style={{
      background: "#fff",
      borderRadius: 16,
      padding: "20px 24px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(98,84,232,0.06)",
      border: "1px solid #EDE9FE",
      display: "flex", flexDirection: "column", gap: 8,
      flex: "1 1 160px", minWidth: 150,
    }}>
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: accent ?? "#111827", letterSpacing: "-0.5px", lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </div>
    </div>
  );
}

function StatutBadge({ status }: { status: string }) {
  const cfg = getStatut(status);
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      background: cfg.bg, color: cfg.text,
      border: `1px solid ${cfg.border}`,
      borderRadius: 20, padding: "3px 10px",
      fontSize: 12, fontWeight: 700, whiteSpace: "nowrap",
    }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: cfg.dot, display: "inline-block",
        ...(status === "RUNNING" ? { animation: "pulse 1.5s ease-in-out infinite" } : {}),
      }} />
      {cfg.label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 24px", borderBottom: "1px solid #F3F4F6" }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: "#F1F5F9" }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ width: "40%", height: 14, borderRadius: 6, background: "#F1F5F9" }} />
        <div style={{ width: "25%", height: 11, borderRadius: 6, background: "#F8FAFC" }} />
      </div>
      <div style={{ width: 80, height: 26, borderRadius: 20, background: "#F1F5F9" }} />
      <div style={{ width: 90, height: 32, borderRadius: 8, background: "#F1F5F9" }} />
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Main component
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function History() {
  const navigate = useNavigate();
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [filterStatut, setFilterStatut] = React.useState<FilterStatut>("ALL");
  const [sort, setSort] = React.useState<SortKey>("latest");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await discoveryService.listJobs({ limit: 100 });
      setJobs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec du chargement de l’historique des discoveries.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  // â”€â”€ Derived stats â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const total = jobs.length;
  const completed = jobs.filter(j => j.status === "DONE").length;
  const failed = jobs.filter(j => j.status === "FAILED").length;
  const running = jobs.filter(j => j.status === "RUNNING").length;

  // â”€â”€ Filtered + sorted â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const filtered = React.useMemo(() => {
    let list = [...jobs];
    if (filterStatut !== "ALL") list = list.filter(j => j.status === filterStatut);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(j =>
        (j.url ?? "").toLowerCase().includes(q) ||
        (j.result?.company ?? "").toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (sort === "latest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sort === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sort === "duration") return (b.duration_s  -1) - (a.duration_s  -1);
      if (sort === "status") return a.status.localeCompare(b.status);
      return 0;
    });
    return list;
  }, [jobs, filterStatut, search, sort]);

  // â”€â”€ Report URL logic â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function reportUrl(job: Job): string | null {
    if (job.status !== "DONE") return null;
    if (job.result?.company_id) return `/company/${job.result.company_id}/report`;
    if (job.result?.company) return `/company/report?name=${encodeURIComponent(job.result.company)}`;
    return null;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Render
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  return (
    <div className="cf-history-page" style={{ background: "#F7F7FB", minHeight: "100vh", fontFamily: "'DM Sans', 'Instrument Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        .job-row { transition: background 0.15s ease; }
        .job-row:hover { background: #FAFBFF !important; }
        .btn-primary { transition: all 0.15s ease; }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 20px rgba(98,84,232,0.35) !important; }
        .btn-ghost:hover { background: #F3F4F6 !important; }
        .filter-pill { transition: all 0.12s ease; cursor: pointer; }
        .open-report-btn { transition: all 0.15s ease; }
        .open-report-btn:hover { background: #6254E8 !important; color: #fff !important; }
        .kpi-card { animation: fadeInUp 0.4s ease both; }
      `}</style>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px 60px" }}>

        {/* â”€â”€ Hero Section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div style={{
          background: "linear-gradient(135deg, #6254E8 0%, #8B7CF6 50%, #A78BFA 100%)",
          borderRadius: 24, padding: "40px 48px", marginBottom: 28,
          position: "relative", overflow: "hidden",
          boxShadow: "0 8px 40px rgba(98,84,232,0.25)",
        }}>
          {/* Decorative circles */}
          <div style={{ position: "absolute", top: -40, right: -40, width: 220, height: 220, borderRadius: "50%", background: "rgba(255,255,255,0.06)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -60, right: 120, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.04)", pointerEvents: "none" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 20, position: "relative" }}>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.15)", borderRadius: 20, padding: "4px 14px", marginBottom: 14 }}>
                <span style={{ fontSize: 14 }}>ðŸ•</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.9)", letterSpacing: "0.05em" }}>HISTORIQUE DISCOVERY</span>
              </div>
              <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900, color: "#fff", letterSpacing: "-0.5px", lineHeight: 1.1 }}>
                Historique des Discoveries
              </h1>
              <p style={{ margin: "10px 0 0", fontSize: 15, color: "rgba(255,255,255,0.75)", maxWidth: 480, lineHeight: 1.5 }}>
                Suivez les URLs analysées, les exécutions du pipeline, les entreprises détectées et les rapports générés.
              </p>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn-primary" onClick={() => navigate("/new-discovery")} style={{
                background: "#fff", color: "#6254E8", border: "none", borderRadius: 10,
                padding: "10px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 8,
                boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
              }}>
                âœ¦ Launch New Discovery
              </button>
              <button className="btn-ghost" onClick={() => navigate("/reports")} style={{
                background: "rgba(255,255,255,0.15)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.3)", borderRadius: 10,
                padding: "10px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>
                Voir les rapports
              </button>
            </div>
          </div>

          {/* Hero stats */}
          {!loading && !error && jobs.length > 0 && (
            <div style={{ display: "flex", gap: 24, marginTop: 28, flexWrap: "wrap" }}>
              {[
                { label: "Total jobs", value: total },
                { label: "Terminé", value: completed },
                { label: "Échoué", value: failed },
                { label: "En cours", value: running },
              ].map(({ label, value }) => (
                <div key={label} style={{ color: "#fff" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{value}</div>
                  <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2, fontWeight: 500 }}>{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* â”€â”€ KPI Cards â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {!loading && !error && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 28 }}>
            <div className="kpi-card" style={{ animationDelay: "0ms", flex: "1 1 150px" }}>
              <KpiCard icon="ALL" label="Total Discoveries" value={total} />
            </div>
            <div className="kpi-card" style={{ animationDelay: "60ms", flex: "1 1 150px" }}>
              <KpiCard icon="✅" label="Terminé" value={completed} accent="#059669" />
            </div>
            <div className="kpi-card" style={{ animationDelay: "120ms", flex: "1 1 150px" }}>
              <KpiCard icon="RUN" label="En cours" value={running} accent="#6254E8" />
            </div>
            <div className="kpi-card" style={{ animationDelay: "180ms", flex: "1 1 150px" }}>
              <KpiCard icon="âŒ" label="Échoué" value={failed} accent="#DC2626" />
            </div>
            <div className="kpi-card" style={{ animationDelay: "240ms", flex: "1 1 150px" }}>
              <KpiCard icon="â±" label="Durée moyenne" value={avgDuration(jobs)} accent="#6254E8" />
            </div>
            <div className="kpi-card" style={{ animationDelay: "300ms", flex: "1 1 150px" }}>
              <KpiCard icon="ðŸ“…" label="Dernière Discovery" value={lastDiscoveryDate(jobs)} />
            </div>
          </div>
        )}

        {/* â”€â”€ Main Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div style={{
          background: "#fff", borderRadius: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 8px 32px rgba(98,84,232,0.07)",
          border: "1px solid #EDE9FE", overflow: "hidden",
        }}>

          {/* Toolbar */}
          <div style={{
            padding: "20px 24px 16px", borderBottom: "1px solid #F3F4F6",
            display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
          }}>
            {/* Search */}
            <div style={{ position: "relative", flex: "1 1 220px", minWidth: 200 }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 16, pointerEvents: "none" }}>ðŸ”</span>
              <input ?? value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by URL or company"¦"
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "9px 12px 9px 36px",
                  border: "1.5px solid #E5E7EB", borderRadius: 10,
                  fontSize: 13, fontWeight: 500, color: "#111827",
                  fontFamily: "inherit", background: "#FAFAFA",
                  outline: "none", transition: "border-color 0.15s",
                }}
                onFocus={e => (e.target.style.borderColor = "#6254E8")}
                onBlur={e => (e.target.style.borderColor = "#E5E7EB")}
              />
            </div>

            {/* Statut filters */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(["ALL", "DONE", "RUNNING", "PENDING", "FAILED"] as const).map(s => (
                <button key={s} className="filter-pill" onClick={() => setFilterStatut(s)} style={{
                  padding: "7px 13px", borderRadius: 20, fontSize: 12, fontWeight: 700,
                  border: `1.5px solid ${filterStatut === s ? "#6254E8" : "#E5E7EB"}`,
                  background: filterStatut === s ? "#6254E8" : "#fff",
                  color: filterStatut === s ? "#fff" : "#6B7280",
                }}>
                  {s === "ALL" ? "Tous" : STATUS[s as JobStatus]?.label ?? s}
                </button>
              ))}
            </div>

            {/* Sort */}
            <select ?? value={sort}
              onChange={e => setSort(e.target.value as SortKey)}
              style={{
                padding: "8px 12px", borderRadius: 10, border: "1.5px solid #E5E7EB",
                fontSize: 13, fontWeight: 600, color: "#374151", background: "#FAFAFA",
                fontFamily: "inherit", cursor: "pointer", outline: "none",
              }}
            >
              <option value="latest">Latest first</option>
              <option value="oldest">Plus anciennes</option>
              <option value="duration">Par durée</option>
              <option value="status">Par statut</option>
            </select>

            {/* Actualiser */}
            <button className="btn-ghost" onClick={load} disabled={loading} style={{
              padding: "8px 16px", borderRadius: 10, border: "1.5px solid #E5E7EB",
              fontSize: 13, fontWeight: 700, color: "#374151", background: "#fff",
              cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{ display: "inline-block", ...(loading ? { animation: "pulse 1s infinite" } : {}) }}>â†»</span>
              Actualiser
            </button>
          </div>

          {/* â”€â”€ Loading â”€â”€â”€ */}
          {loading && (
            <div>
              {[...Array(6)].map((_, i) => <SkeletonRow key={i} />)}
              <div style={{ textAlign: "center", padding: "16px", fontSize: 13, color: "#9CA3AF", fontWeight: 500 }}>
                Loading discovery history"¦
              </div>
            </div>
          )}

          {/* â”€â”€ Error â”€â”€â”€ */}
          {!loading && error && (
            <div style={{ padding: "60px 24px", textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>âš ï¸</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#DC2626", marginBottom: 6 }}>Échec du chargement de l’historique</div>
              <div style={{ fontSize: 13, color: "#6B7280", marginBottom: 20, maxWidth: 380, margin: "0 auto 20px" }}>{error}</div>
              <button className="btn-primary" onClick={load} style={{
                background: "#6254E8", color: "#fff", border: "none", borderRadius: 10,
                padding: "10px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>
                Réessayer
              </button>
            </div>
          )}

          {/* â”€â”€ Empty â”€â”€â”€ */}
          {!loading && !error && jobs.length === 0 && (
            <div style={{ padding: "72px 24px", textAlign: "center" }}>
              <div style={{
                width: 80, height: 80, borderRadius: 24, background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 20px", fontSize: 36,
              }}>ðŸ”Ž</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#111827", marginBottom: 8 }}>Aucune discovery pour le moment</div>
              <div style={{ fontSize: 14, color: "#6B7280", maxWidth: 380, margin: "0 auto 24px", lineHeight: 1.6 }}>
                Lancez votre première discovery pour suivre les entreprises analysées et les rapports générés.
              </div>
              <button className="btn-primary" onClick={() => navigate("/new-discovery")} style={{
                background: "linear-gradient(135deg,#6254E8,#8B7CF6)",
                color: "#fff", border: "none", borderRadius: 10,
                padding: "12px 28px", fontSize: 14, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 4px 14px rgba(98,84,232,0.3)",
              }}>
                âœ¦ Launch New Discovery
              </button>
            </div>
          )}

          {/* â”€â”€ No filter results â”€â”€â”€ */}
          {!loading && !error && jobs.length > 0 && filtered.length === 0 && (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>ðŸ”</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#374151", marginBottom: 6 }}>Aucun résultat ne correspond aux filtres</div>
              <button onClick={() => { setSearch(""); setFilterStatut("ALL"); }} style={{
                background: "none", border: "none", color: "#6254E8", fontSize: 13,
                fontWeight: 700, cursor: "pointer", marginTop: 8,
              }}>
                Réinitialiser les filtres
              </button>
            </div>
          )}

          {/* â”€â”€ Job rows â”€â”€â”€ */}
          {!loading && !error && filtered.length > 0 && (
            <>
              {/* Table header */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "2fr 1.2fr 120px 90px 90px 130px",
                gap: 8, padding: "10px 24px",
                background: "#FAFBFF", borderBottom: "1px solid #F3F4F6",
              }}>
                {["URL analysée", "Entreprise détectée", "Statut", "Durée", "Score", "Actions"].map(h => (
                  <div key={h} style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {h}
                  </div>
                ))}
              </div>

              {filtered.map((job, idx) => {
                const rUrl = reportUrl(job);
                const company = job.result?.company;
                const domain = extractDomain(job.url);
                const score = job.result?.score;
                const completeness = job.result?.completeness;

                return (
                  <div key={job.id} className="job-row" style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1.2fr 120px 90px 90px 130px",
                    gap: 8, padding: "16px 24px",
                    borderBottom: idx < filtered.length - 1 ? "1px solid #F3F4F6" : "none",
                    alignItems: "center",
                  }}>

                    {/* Col 1: URL */}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                          background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
                          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
                        }}>
                          ðŸŒ
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {domain}
                          </div>
                          <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {formatDate(job.created_at)}
                          </div>
                        </div>
                      </div>
                      {job.status === "FAILED" && job.error && (
                        <div style={{
                          marginTop: 6, fontSize: 11, color: "#991B1B",
                          background: "#FEF2F2", border: "1px solid #FECACA",
                          borderRadius: 6, padding: "3px 8px", display: "inline-block",
                          maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                        }}>
                          {job.error}
                        </div>
                      )}
                    </div>

                    {/* Col 2: Company */}
                    <div>
                      {company ? (
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: 6,
                          background: "#EDE9FE", color: "#4338CA",
                          border: "1px solid #C4B5FD",
                          borderRadius: 20, padding: "4px 12px",
                          fontSize: 12, fontWeight: 700,
                        }}>
                          ðŸ¢ {company}
                        </span>
                      ) : (
                        <span style={{ fontSize: 13, color: "#D1D5DB" }}>"”</span>
                      )}
                    </div>

                    {/* Col 3: Statut */}
                    <div>
                      <StatutBadge status={job.status} />
                      {job.status === "RUNNING" && (
                        <div style={{ fontSize: 11, color: "#6B7280", marginTop: 4 }}>Still running"¦</div>
                      )}
                    </div>

                    {/* Col 4: Durée */}
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
                      {formatDuration(job.duration_s)}
                    </div>

                    {/* Col 5: Score / Completeness */}
                    <div>
                      {score != null ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                          <span style={{ fontSize: 14, fontWeight: 800, color: "#6254E8" }}>{score}</span>
                          {completeness != null && (
                            <span style={{ fontSize: 11, color: "#9CA3AF" }}>{completeness}% complete</span>
                          )}
                        </div>
                      ) : completeness != null ? (
                        <span style={{ fontSize: 12, color: "#9CA3AF" }}>{completeness}%</span>
                      ) : (
                        <span style={{ fontSize: 13, color: "#D1D5DB" }}>"”</span>
                      )}
                    </div>

                    {/* Col 6: Actions */}
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      {rUrl ? (
                        <button className="open-report-btn" onClick={() => navigate(rUrl)} style={{
                          padding: "7px 14px", borderRadius: 8,
                          border: "1.5px solid #6254E8", background: "#fff",
                          color: "#6254E8", fontSize: 12, fontWeight: 700,
                          cursor: "pointer", fontFamily: "inherit",
                          display: "flex", alignItems: "center", gap: 5,
                          whiteSpace: "nowrap",
                        }}>
                          ðŸ“Š Open Report
                        </button>
                      ) : job.status === "RUNNING" ? (
                        <span style={{ fontSize: 12, color: "#6254E8", fontWeight: 600 }}>In progress"¦</span>
                      ) : job.status === "PENDING" ? (
                        <span style={{ fontSize: 12, color: "#92400E", fontWeight: 600 }}>En attente</span>
                      ) : (
                        <span style={{ fontSize: 12, color: "#D1D5DB" }}>Aucun rapport</span>
                      )}
                    </div>

                  </div>
                );
              })}

              {/* Footer */}
              <div style={{
                padding: "12px 24px", background: "#FAFBFF",
                borderTop: "1px solid #F3F4F6",
                display: "flex", justifyContent: "space-between", alignItems: "center",
              }}>
                <span style={{ fontSize: 12, color: "#9CA3AF", fontWeight: 500 }}>
                  {filtered.length} of {total} discoveries
                </span>
                <button onClick={() => navigate("/new-discovery")} style={{
                  background: "none", border: "none", color: "#6254E8",
                  fontSize: 12, fontWeight: 700, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 4,
                }}>
                  âœ¦ Launch New Discovery â†’
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

