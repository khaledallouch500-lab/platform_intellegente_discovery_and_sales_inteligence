// @ts-nocheck
// src/pages/Inbox.tsx — Notification Command Center · Confoline ?? import React from "react";
import { useNavigate } from "react-router-dom";
import { discoveryService } from "../services/discovery.service";
import { prospectsService } from "../services/prospects.service";
import { inboxService } from "../services/inbox.service";
import type { InboxNotification, NotificationType, NotificationPriority } from "../types/Inbox";
import { NOTIF_TYPE_CONFIG, PRIORITY_CONFIG } from "../types/Inbox";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function formatRelative(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  } catch { return iso; }
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch { return iso; }
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function KpiCard({ icon, label, value, accent, delay = 0 }: {
  icon: string; label: string; value: number; accent?: string; delay?: number;
}) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16, padding: "18px 22px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(98,84,232,0.06)",
      border: "1px solid #EDE9FE", flex: "1 1 130px", minWidth: 120,
      animation: `fadeInUp 0.38s ease ${delay}ms both`,
    }}>
      <div style={{ fontSize: 20, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 28, fontWeight: 900, color: accent ?? "#111827", letterSpacing: "-0.5px", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 6 }}>{label}</div>
    </div>
  );
}

function TypeBadge({ type }: { type: NotificationType }) {
  const cfg = NOTIF_TYPE_CONFIG[type];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
      borderRadius: 16, padding: "3px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
    }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function PriorityPill({ priority }: { priority: NotificationPriority }) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <span style={{
      fontSize: 10, fontWeight: 800, background: cfg.bg, color: cfg.color,
      border: `1px solid ${cfg.border}`, borderRadius: 10, padding: "2px 8px",
    }}>
      {cfg.label.toUpperCase()}
    </span>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: "18px 22px", border: "1px solid #EDE9FE", marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: "#F1F5F9", flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: "55%", height: 14, borderRadius: 6, background: "#F1F5F9", marginBottom: 8 }} />
          <div style={{ width: "80%", height: 11, borderRadius: 6, background: "#F8FAFC", marginBottom: 6 }} />
          <div style={{ width: "35%", height: 11, borderRadius: 6, background: "#F8FAFC" }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Notification Card
// ─────────────────────────────────────────────

function NotifCard({
  notif, selected, onClick, onRead, onUnread, onDelete, onNavigate,
}: {
  notif: InboxNotification;
  selected: boolean;
  onClick: () => void;
  onRead: (id: string) => void;
  onUnread: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (url: string) => void;
}) {
  const cfg = NOTIF_TYPE_CONFIG[notif.type];
  const pcfg = PRIORITY_CONFIG[notif.priority];
  const isUnread = notif.status === "unread";

  return (
    <div
      onClick={onClick}
      style={{
        background: selected ? "#F8F7FF" : isUnread ? "#FEFEFF" : "#fff",
        borderRadius: 16,
        border: `1.5px solid ${selected ? "#6254E8" : isUnread ? "#EDE9FE" : "#F3F4F6"}`,
        padding: "16px 20px",
        cursor: "pointer",
        transition: "all 0.15s ease",
        boxShadow: selected
          ? "0 0 0 3px rgba(98,84,232,0.12)"
          : isUnread
            ? "0 2px 12px rgba(98,84,232,0.08)"
            : "none",
        position: "relative",
      }}
    >
      {/* Unread dot */}
      {isUnread && (
        <div style={{
          position: "absolute", top: 18, left: -6, width: 12, height: 12,
          borderRadius: "50%", background: "#6254E8",
          border: "2px solid #F5F7FB",
        }} />
      )}

      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        {/* Type icon */}
        <div style={{
          width: 42, height: 42, borderRadius: 13, flexShrink: 0,
          background: cfg.bg, border: `1.5px solid ${cfg.border}`,
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
        }}>
          {cfg.icon}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 4 }}>
            <div style={{ fontSize: 13, fontWeight: isUnread ? 800 : 600, color: "#111827",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
              {notif.title}
            </div>
            <div style={{ fontSize: 11, color: "#9CA3AF", whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatRelative(notif.created_at)}
            </div>
          </div>

          <div style={{ fontSize: 12, color: "#6B7280", lineHeight: 1.5, marginBottom: 10,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {notif.message}
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <TypeBadge type={notif.type} />
            <PriorityPill priority={notif.priority} />
            {notif.related_company_name && (
              <span style={{ fontSize: 11, fontWeight: 700, color: "#6254E8", background: "#EDE9FE",
                border: "1px solid #C4B5FD", borderRadius: 10, padding: "2px 8px" }}>
                🏢 {notif.related_company_name}
              </span>
            )}
          </div>

          {/* Quick actions */}
          <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }} onClick={e => e.stopPropagation()}>
            {notif.action_url && (
              <button onClick={() => onNavigate(notif.action_url!)} style={{
                padding: "5px 12px", borderRadius: 8, border: "1.5px solid #6254E8",
                background: "#fff", color: "#6254E8", fontSize: 11, fontWeight: 700, cursor: "pointer",
                transition: "all 0.12s",
              }}>
                {notif.type === "job_completed" ? "📊 Open Report" :
                  notif.type === "job_failed" ? "🔧 Pipeline Monitor" :
                  notif.type === "hot_prospect" ? "📊 Open Report" : "→ View"}
              </button>
            )}
            {notif.related_company_id && notif.type === "hot_prospect" && (
              <button onClick={() => onNavigate(`/prospects/${notif.related_company_id}`)} style={{
                padding: "5px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB",
                background: "#fff", color: "#374151", fontSize: 11, fontWeight: 700, cursor: "pointer",
              }}>
                👤 Prospect
              </button>
            )}
            {isUnread ? (
              <button onClick={() => onRead(notif.notification_id)} style={{
                padding: "5px 10px", borderRadius: 8, border: "1.5px solid #E5E7EB",
                background: "#fff", color: "#9CA3AF", fontSize: 11, cursor: "pointer",
              }}>✓ Mark read</button>
            ) : (
              <button onClick={() => onUnread(notif.notification_id)} style={{
                padding: "5px 10px", borderRadius: 8, border: "1.5px solid #E5E7EB",
                background: "#fff", color: "#9CA3AF", fontSize: 11, cursor: "pointer",
              }}>○ Mark unread</button>
            )}
            {!notif.notification_id.startsWith("derived:") && (
              <button onClick={() => onDelete(notif.notification_id)} style={{
                padding: "5px 8px", borderRadius: 8, border: "1.5px solid #FECACA",
                background: "#FEF2F2", color: "#DC2626", fontSize: 11, cursor: "pointer",
              }}>🗑</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Detail Panel
// ─────────────────────────────────────────────

function DetailPanel({ notif, onClose, onNavigate }: {
  notif: InboxNotification;
  onClose: () => void;
  onNavigate: (url: string) => void;
}) {
  const cfg = NOTIF_TYPE_CONFIG[notif.type];

  return (
    <div style={{
      position: "fixed", right: 0, top: 0, bottom: 0, width: 400,
      background: "#fff", borderLeft: "1px solid #EDE9FE",
      boxShadow: "-8px 0 40px rgba(98,84,232,0.1)",
      zIndex: 100, overflowY: "auto", display: "flex", flexDirection: "column",
      animation: "slideIn 0.2s ease",
    }}>
      <style>{`@keyframes slideIn { from { transform: translateX(40px); opacity:0 } to { transform: translateX(0); opacity:1 } }`}</style>

      {/* Header */}
      <div style={{ padding: "20px 24px", borderBottom: "1px solid #F3F4F6", background: `${cfg.bg}`, flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ fontSize: 28 }}>{cfg.icon}</div>
            <div>
              <TypeBadge type={notif.type} />
              <div style={{ fontSize: 15, fontWeight: 800, color: "#111827", marginTop: 6, lineHeight: 1.3 }}>
                {notif.title}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#9CA3AF", padding: 4 }}>✕</button>
        </div>
      </div>

      <div style={{ padding: "20px 24px", flex: 1 }}>
        {/* Priority */}
        <div style={{ marginBottom: 16 }}><PriorityPill priority={notif.priority} /></div>

        {/* Message */}
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.7, marginBottom: 20, background: "#FAFBFF",
          border: "1px solid #EDE9FE", borderRadius: 12, padding: "14px 16px" }}>
          {notif.message}
        </div>

        {/* Meta fields */}
        {[
          ["Created", formatDate(notif.created_at)],
          notif.read_at ? ["Read at", formatDate(notif.read_at)] : null,
          notif.related_company_name ? ["Company", notif.related_company_name] : null,
          notif.related_job_id ? ["Job ID", notif.related_job_id] : null,
        ].filter(Boolean).map(([k, v]) => (
          <div key={k as string} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F9FAFB" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#9CA3AF" }}>{k}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>{v}</span>
          </div>
        ))}

        {/* Technical error details */}
        {notif.type === "job_failed" && notif.meta?.error && (
          <div style={{ marginTop: 16, background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#991B1B", marginBottom: 6 }}>Technical Error</div>
            <div style={{ fontSize: 12, color: "#991B1B", wordBreak: "break-word", fontFamily: "monospace", lineHeight: 1.5 }}>
              {String(notif.meta.error)}
            </div>
          </div>
        )}

        {/* Prospect meta for HOT */}
        {notif.type === "hot_prospect" && notif.meta && (
          <div style={{ marginTop: 16, background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#92400E", marginBottom: 8 }}>Prospect Intelligence</div>
            {[
              ["Score", notif.meta.score],
              ["Signals", notif.meta.nb_signals_total],
              ["Recommended", notif.meta.recommended_service],
              ["Cluster", notif.meta.cluster_label],
            ].filter(([, v]) => v != null).map(([k, v]) => (
              <div key={k as string} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                <span style={{ fontSize: 12, color: "#92400E", fontWeight: 600 }}>{k}</span>
                <span style={{ fontSize: 12, color: "#92400E", fontWeight: 700 }}>{String(v)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div style={{ padding: "16px 24px", borderTop: "1px solid #F3F4F6", flexShrink: 0, display: "flex", gap: 10 }}>
        {notif.action_url && (
          <button onClick={() => onNavigate(notif.action_url!)} style={{
            flex: 1, padding: "10px", borderRadius: 10, border: "none",
            background: "linear-gradient(135deg,#6254E8,#8B7CF6)",
            color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>
            {notif.type === "job_completed" ? "📊 Open Report" :
              notif.type === "job_failed" ? "🔧 Pipeline Monitor" :
              notif.type === "hot_prospect" ? "📊 Open Report" : "→ View"}
          </button>
        )}
        <button onClick={onClose} style={{
          flex: 1, padding: "10px", borderRadius: 10, border: "1.5px solid #E5E7EB",
          background: "#fff", color: "#374151", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>Close</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Filter types
// ─────────────────────────────────────────────

type FilterCategory = "all" | "unread" | NotificationType;
type SortMode = "newest" | "oldest" | "priority" | "unread_first";

const CATEGORIES: { key: FilterCategory; label: string; icon: string }[] = [
  { key: "all",               label: "All",                icon: "📬" },
  { key: "unread",            label: "Unread",             icon: "🔵" },
  { key: "job_completed",     label: "Jobs Completed",     icon: "✅" },
  { key: "hot_prospect",      label: "HOT Prospects",      icon: "🔥" },
  { key: "job_failed",        label: "Pipeline Errors",    icon: "💥" },
  { key: "internal_message",  label: "Internal Messages",  icon: "💬" },
  { key: "manager_assignment",label: "Manager Assignments",icon: "📋" },
];

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export default function Inbox() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = React.useState<InboxNotification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<InboxNotification | null>(null);

  const [category, setCategory] = React.useState<FilterCategory>("all");
  const [search, setSearch] = React.useState("");
  const [filterPriority, setFilterPriority] = React.useState<NotificationPriority | "ALL">("ALL");
  const [sortMode, setSortMode] = React.useState<SortMode>("newest");

  // ── Load ─────────────────────────────────
  const load = React.useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [jobs, prospects] = await Promise.all([
        discoveryService.listJobs({ limit: 100 }),
        prospectsService.list({ limit: 100 }).catch(() => []),
      ]);
      const merged = inboxService.merge(jobs, prospects);
      setNotifications(merged);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load inbox.");
    } finally { setLoading(false); }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  // ── Stats ────────────────────────────────
  const stats = React.useMemo(() => ({
    total: notifications.length,
    unread: notifications.filter(n => n.status === "unread").length,
    jobsDone: notifications.filter(n => n.type === "job_completed").length,
    hotProspects: notifications.filter(n => n.type === "hot_prospect").length,
    errors: notifications.filter(n => n.type === "job_failed").length,
    assignments: notifications.filter(n => n.type === "manager_assignment").length,
    messages: notifications.filter(n => n.type === "internal_message").length,
  }), [notifications]);

  // ── Category counts ────────────────────────
  const catCount = (key: FilterCategory): number => {
    if (key === "all") return notifications.length;
    if (key === "unread") return stats.unread;
    return notifications.filter(n => n.type === key).length;
  };

  // ── Filtered list ─────────────────────────
  const filtered = React.useMemo(() => {
    let list = [...notifications];
    if (category === "unread") list = list.filter(n => n.status === "unread");
    else if (category !== "all") list = list.filter(n => n.type === category);
    if (filterPriority !== "ALL") list = list.filter(n => n.priority === filterPriority);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        (n.related_company_name ?? "").toLowerCase().includes(q)
      );
    }
    if (sortMode === "oldest") list = list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    else if (sortMode === "priority") {
      const rank: Record<NotificationPriority, number> = { critical: 4, high: 3, medium: 2, low: 1 };
      list = list.sort((a, b) => rank[b.priority] - rank[a.priority]);
    }
    else if (sortMode === "unread_first") list = list.sort((a, b) => (a.status === "unread" ? -1 : 1) - (b.status === "unread" ? -1 : 1));
    else list = list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return list;
  }, [notifications, category, filterPriority, search, sortMode]);

  // ── Handlers ─────────────────────────────
  const refresh = () => { setNotifications(prev => [...prev]); };

  const handleRead = (id: string) => {
    inboxService.markRead(id);
    setNotifications(prev => prev.map(n => n.notification_id === id ? { ...n, status: "read" } : n));
    if (selected?.notification_id === id) setSelected(prev => prev ? { ...prev, status: "read" } : prev);
  };

  const handleUnread = (id: string) => {
    inboxService.markUnread(id);
    setNotifications(prev => prev.map(n => n.notification_id === id ? { ...n, status: "unread" } : n));
  };

  const handleDelete = (id: string) => {
    inboxService.delete(id);
    setNotifications(prev => prev.filter(n => n.notification_id !== id));
    if (selected?.notification_id === id) setSelected(null);
  };

  const handleMarkAllRead = () => {
    inboxService.markAllRead(notifications);
    setNotifications(prev => prev.map(n => ({ ...n, status: "read" })));
    refresh();
  };

  const handleSelect = (notif: InboxNotification) => {
    setSelected(notif);
    if (notif.status === "unread") handleRead(notif.notification_id);
  };

  const handleNavigate = (url: string) => { setSelected(null); navigate(url); };

  // ─────────────────────────────────────────
  return (
    <div className="cf-inbox-page" style={{ background: "#F7F7FB", minHeight: "100vh", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        @keyframes fadeInUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        .notif-card:hover { box-shadow: 0 4px 20px rgba(98,84,232,0.12) !important; }
        .cat-pill:hover { background: #EDE9FE !important; color: #6254E8 !important; }
        .ib-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(98,84,232,0.3) !important; }
      `}</style>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 80px" }}>

        {/* ── HERO ──────────────────────────────── */}
        <div style={{
          background: "linear-gradient(135deg,#4F46E5 0%,#6254E8 40%,#8B7CF6 100%)",
          borderRadius: 24, padding: "38px 48px", marginBottom: 28,
          position: "relative", overflow: "hidden",
          boxShadow: "0 8px 40px rgba(98,84,232,0.28)",
        }}>
          <div style={{ position: "absolute", top: -50, right: -30, width: 250, height: 250, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 20, position: "relative" }}>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.15)", borderRadius: 20, padding: "4px 14px", marginBottom: 14 }}>
                {stats.unread > 0
                  ? <><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FCD34D", display: "inline-block" }} /><span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", letterSpacing: "0.06em" }}>{stats.unread} UNREAD</span></>
                  : <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", letterSpacing: "0.06em" }}>INBOX</span>
                }
              </div>
              <h1 style={{ margin: 0, fontSize: 32, fontWeight: 900, color: "#fff", letterSpacing: "-0.5px" }}>Inbox</h1>
              <p style={{ margin: "10px 0 0", fontSize: 14, color: "rgba(255,255,255,0.72)", maxWidth: 500, lineHeight: 1.6 }}>
                Centralize discovery alerts, pipeline errors, HOT prospect notifications and manager assignments.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="ib-btn" onClick={() => navigate("/new-discovery")} style={{
                background: "#fff", color: "#6254E8", border: "none", borderRadius: 10,
                padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 2px 12px rgba(0,0,0,0.15)", transition: "all 0.15s",
              }}>✦ New Discovery</button>
              <button onClick={() => navigate("/pipeline-monitor")} style={{
                background: "rgba(255,255,255,0.15)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.28)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>Pipeline Monitor</button>
              <button onClick={() => navigate("/tasks")} style={{
                background: "rgba(255,255,255,0.1)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.2)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>Tasks</button>
            </div>
          </div>

          {/* Hero stats */}
          {!loading && (
            <div style={{ display: "flex", gap: 28, marginTop: 24, flexWrap: "wrap" }}>
              {[
                { label: "Unread", val: stats.unread },
                { label: "HOT Prospects", val: stats.hotProspects },
                { label: "Pipeline Errors", val: stats.errors },
                { label: "Jobs Done", val: stats.jobsDone },
              ].map(({ label, val }) => (
                <div key={label} style={{ color: "#fff" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2, fontWeight: 500 }}>{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── KPI CARDS ─────────────────────────── */}
        {!loading && !error && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
            <KpiCard icon="📬" label="Total"             value={stats.total}        delay={0} />
            <KpiCard icon="🔵" label="Unread"            value={stats.unread}       accent="#6254E8" delay={60} />
            <KpiCard icon="✅" label="Jobs Completed"    value={stats.jobsDone}     accent="#059669" delay={120} />
            <KpiCard icon="🔥" label="HOT Prospects"     value={stats.hotProspects} accent="#D97706" delay={180} />
            <KpiCard icon="💥" label="Pipeline Errors"   value={stats.errors}       accent="#DC2626" delay={240} />
            <KpiCard icon="📋" label="Assignments"       value={stats.assignments}  accent="#7C3AED" delay={300} />
            <KpiCard icon="💬" label="Messages"          value={stats.messages}     delay={360} />
          </div>
        )}

        {/* ── MAIN LAYOUT ───────────────────────── */}
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>

          {/* ── LEFT SIDEBAR ─────────────────────── */}
          <div style={{
            width: 220, flexShrink: 0,
            background: "#fff", borderRadius: 20, padding: "16px 12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
            border: "1px solid #EDE9FE",
            position: "sticky", top: 24,
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10, padding: "0 8px" }}>
              Categories
            </div>
            {CATEGORIES.map(c => {
              const count = catCount(c.key);
              const active = category === c.key;
              return (
                <button key={c.key} className="cat-pill" onClick={() => setCategory(c.key)} style={{
                  width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "9px 10px", borderRadius: 10, border: "none", cursor: "pointer",
                  background: active ? "#EDE9FE" : "transparent",
                  color: active ? "#6254E8" : "#374151",
                  marginBottom: 2, transition: "all 0.12s",
                }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: active ? 800 : 600 }}>
                    <span>{c.icon}</span> {c.label}
                  </span>
                  {count > 0 && (
                    <span style={{
                      fontSize: 11, fontWeight: 800, borderRadius: 20, padding: "1px 7px",
                      background: active ? "#6254E8" : "#F3F4F6",
                      color: active ? "#fff" : "#6B7280",
                    }}>{count}</span>
                  )}
                </button>
              );
            })}

            {/* Mark all read */}
            {stats.unread > 0 && (
              <button onClick={handleMarkAllRead} style={{
                width: "100%", marginTop: 12, padding: "9px 10px", borderRadius: 10,
                border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151",
                fontSize: 12, fontWeight: 700, cursor: "pointer",
              }}>
                ✓ Mark all read
              </button>
            )}

            <button onClick={load} style={{
              width: "100%", marginTop: 6, padding: "9px 10px", borderRadius: 10,
              border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151",
              fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}>
              ↻ Refresh
            </button>
          </div>

          {/* ── CENTER CONTENT ───────────────────── */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* Toolbar */}
            <div style={{
              background: "#fff", borderRadius: 14, padding: "12px 16px", marginBottom: 16,
              border: "1px solid #EDE9FE", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap",
            }}>
              <div style={{ position: "relative", flex: "1 1 180px" }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 14 }}>🔍</span>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search notifications…"
                  style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px 8px 30px",
                    border: "1.5px solid #E5E7EB", borderRadius: 9, fontSize: 13, fontFamily: "inherit",
                    background: "#FAFAFA", outline: "none" }}
                  onFocus={e => (e.target.style.borderColor = "#6254E8")}
                  onBlur={e => (e.target.style.borderColor = "#E5E7EB")}
                />
              </div>
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as NotificationPriority | "ALL")} style={{
                padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
                fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
              }}>
                <option value="ALL">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select value={sortMode} onChange={e => setSortMode(e.target.value as SortMode)} style={{
                padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
                fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
              }}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="priority">Priority first</option>
                <option value="unread_first">Unread first</option>
              </select>
              <span style={{ fontSize: 12, color: "#9CA3AF", marginLeft: "auto" }}>
                {filtered.length} notification{filtered.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* ── Loading ─────────────────────────── */}
            {loading && (
              <div>
                {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
                <div style={{ textAlign: "center", padding: 16, fontSize: 13, color: "#9CA3AF" }}>Loading inbox…</div>
              </div>
            )}

            {/* ── Error ───────────────────────────── */}
            {!loading && error && (
              <div style={{ background: "#fff", borderRadius: 20, padding: "60px 24px", textAlign: "center", border: "1px solid #EDE9FE" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#DC2626", marginBottom: 16 }}>{error}</div>
                <button onClick={load} style={{ background: "#6254E8", color: "#fff", border: "none", borderRadius: 10, padding: "10px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                  ↺ Retry
                </button>
              </div>
            )}

            {/* ── Empty ───────────────────────────── */}
            {!loading && !error && notifications.length === 0 && (
              <div style={{ background: "#fff", borderRadius: 20, padding: "80px 24px", textAlign: "center", border: "1px solid #EDE9FE" }}>
                <div style={{ width: 80, height: 80, borderRadius: 22, margin: "0 auto 20px",
                  background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38 }}>📬</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: "#111827", marginBottom: 8 }}>Inbox is clear</div>
                <div style={{ fontSize: 14, color: "#6B7280", maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.6 }}>
                  Discovery alerts, pipeline errors, HOT prospect notifications and manager assignments will appear here.
                </div>
                <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                  <button onClick={() => navigate("/new-discovery")} style={{
                    background: "linear-gradient(135deg,#6254E8,#8B7CF6)", color: "#fff",
                    border: "none", borderRadius: 10, padding: "11px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
                  }}>✦ Launch Discovery</button>
                  <button onClick={() => navigate("/prospects")} style={{
                    background: "#fff", color: "#6254E8", border: "1.5px solid #6254E8",
                    borderRadius: 10, padding: "11px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
                  }}>View Prospects</button>
                </div>
              </div>
            )}

            {/* ── No filter results ───────────────── */}
            {!loading && !error && notifications.length > 0 && filtered.length === 0 && (
              <div style={{ textAlign: "center", padding: "48px 24px", color: "#9CA3AF" }}>
                <div style={{ fontSize: 30, marginBottom: 10 }}>🔍</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#374151", marginBottom: 8 }}>No notifications match</div>
                <button onClick={() => { setSearch(""); setFilterPriority("ALL"); setCategory("all"); }} style={{
                  background: "none", border: "none", color: "#6254E8", fontSize: 13, fontWeight: 700, cursor: "pointer",
                }}>Clear filters</button>
              </div>
            )}

            {/* ── Notification list ───────────────── */}
            {!loading && !error && filtered.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Section: Critical/High unread first hint */}
                {filtered.some(n => n.priority === "critical" && n.status === "unread") && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px",
                    background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10 }}>
                    <span style={{ fontSize: 14 }}>🚨</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#991B1B" }}>
                      {filtered.filter(n => n.priority === "critical" && n.status === "unread").length} critical notification{filtered.filter(n => n.priority === "critical" && n.status === "unread").length > 1 ? "s" : ""} require your attention
                    </span>
                  </div>
                )}

                {filtered.map(notif => (
                  <div key={notif.notification_id} className="notif-card">
                    <NotifCard
      notif={notif}
                      selected={selected?.notification_id === notif.notification_id}
                      onClick={() => handleSelect(notif)}
                      onRead={handleRead}
                      onUnread={handleUnread}
                      onDelete={handleDelete}
                      onNavigate={handleNavigate}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── DETAIL PANEL ──────────────────────── */}
      {selected && (
        <>
          <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.15)", zIndex: 99 }} />
          <DetailPanel notif={selected} onClose={() => setSelected(null)} onNavigate={handleNavigate} />
        </>
      )}
    </div>
  );
}