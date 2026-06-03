// src/pages/Tasks.tsx — Sales Tasks · Action Center · Confoline ?? import React from "react";
import { useNavigate } from "react-router-dom";
import { prospectsService } from "../services/prospects.service";
import { tasksService, type CreateTaskPayload } from "../services/tasks.service";
import type { Task, TaskType, TaskStatus, TaskPriority } from "../types/Task";
import type { Prospect } from "../types/Prospect";
import {
  TASK_TYPE_CONFIG, PRIORITY_CONFIG, STATUS_CONFIG,
} from "../types/Task";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function todayISO(): string { return new Date().toISOString().split("T")[0]; }

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
  } catch { return iso; }
}

function isOverdue(due: string, status: TaskStatus): boolean {
  if (status === "done") return false;
  return due < todayISO();
}

function isDueToday(due: string, status: TaskStatus): boolean {
  if (status === "done") return false;
  return due === todayISO();
}

function scoreColor(score: number): string {
  if (score >= 75) return "#059669";
  if (score >= 45) return "#D97706";
  return "#DC2626";
}

// ─────────────────────────────────────────────
// Suggestion logic from real prospects
// ─────────────────────────────────────────────

type Suggestion = {
  prospect: Prospect;
  action: TaskType;
  reason: string;
  priority: TaskPriority;
};

function buildSuggestions(prospects: Prospect[], existingTasks: Task[]): Suggestion[] {
  const existingKey = new Set(existingTasks.map(t => `${t.company_id}:${t.type}`));
  const suggestions: Suggestion[] = [];

  for (const p of prospects) {
    const score = p.score ?? 0;
    const label = p.label ?? "";
    const rank = p.priority_rank ?? 999;

    // HOT → Contact company
  if (label === "HOT" && !existingKey.has(`${p.company_id}:contact_company`)) {
      suggestions.push({ prospect: p, action: "contact_company", reason: "Label HOT — high-priority prospect", priority: "high" });
    }
    // recommended_service → Prepare pitch
  if (p.recommended_service && !existingKey.has(`${p.company_id}:prepare_pitch`)) {
      suggestions.push({ prospect: p, action: "prepare_pitch", reason: `Recommended service: ${p.recommended_service}`, priority: label === "HOT" ? "high" : "medium" });
    }
    // WARM + score ≥ 55 → Review report
  if (label === "WARM" && score >= 55 && !existingKey.has(`${p.company_id}:review_report`)) {
      suggestions.push({ prospect: p, action: "review_report", reason: `Score ${score} — approaching HOT threshold`, priority: "medium" });
    }
    // High signals → Follow up
  if ((p.nb_signals_total ?? 0) >= 5 && !existingKey.has(`${p.company_id}:follow_up`)) {
      suggestions.push({ prospect: p, action: "follow_up", reason: `${p.nb_signals_total} signals detected`, priority: "medium" });
    }
    // Top-ranked → Ask validation
  if (rank <= 3 && !existingKey.has(`${p.company_id}:ask_validation`)) {
      suggestions.push({ prospect: p, action: "ask_validation", reason: `Priority rank #${rank} — request manager approval`, priority: "high" });
    }
    // Low confidence → Review report
  if ((p.confidence_factor ?? 1) < 0.6 && !existingKey.has(`${p.company_id}:review_report`)) {
      suggestions.push({ prospect: p, action: "review_report", reason: `Low confidence factor (${Math.round((p.confidence_factor ?? 0) * 100)}%) — needs human review`, priority: "low" });
    }
  }

  // Deduplicate: one suggestion per prospect per action
  const seen = new Set<string>();
  return suggestions.filter(s => {
    const k = `${s.prospect.company_id}:${s.action}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 12); // cap at 12
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function KpiCard({ icon, label, value, accent, delay = 0 }: {
  icon: string; label: string; value: number | string; accent?: string; delay?: number;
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

function TypeBadge({ type }: { type: TaskType }) {
  const cfg = TASK_TYPE_CONFIG[type];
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

function PriorityBadge({ priority }: { priority: TaskPriority }) {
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

function StatusDot({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: cfg.color }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: cfg.dot, display: "inline-block",
        ...(status === "in_progress" ? { animation: "pulse 1.4s ease-in-out infinite" } : {})
      }} />
      {cfg.label}
    </span>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "18px 20px", border: "1px solid #EDE9FE", marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <div style={{ width: "55%", height: 14, borderRadius: 6, background: "#F1F5F9" }} />
        <div style={{ width: "30%", height: 14, borderRadius: 6, background: "#F8FAFC" }} />
      </div>
      <div style={{ width: "40%", height: 11, borderRadius: 6, background: "#F8FAFC" }} />
    </div>
  );
}

// ─────────────────────────────────────────────
// Task Card
// ─────────────────────────────────────────────

function TaskCard({
  task, prospect, onStatusChange, onDelete, onEdit, onReport, onViewProspect,
}: {
  task: Task;
  prospect?: Prospect;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
  onReport: (task: Task) => void;
  onViewProspect: (task: Task) => void;
}) {
  const overdue = isOverdue(task.due_date, task.status);
  const dueToday = isDueToday(task.due_date, task.status);
  const [showActions, setShowActions] = React.useState(false);

  return (
    <div ?? onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      style={{
        background: task.status === "done" ? "#FAFBFF" : "#fff",
        borderRadius: 14,
        border: `1.5px solid ${overdue ? "#FECACA" : task.status === "done" ? "#E5E7EB" : "#EDE9FE"}`,
        padding: "16px 18px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 2px 10px rgba(98,84,232,0.05)",
        opacity: task.status === "done" ? 0.7 : 1,
        transition: "box-shadow 0.15s ease, transform 0.15s ease",
        position: "relative",
        cursor: "default",
      }}
    >
      {/* Overdue ribbon */}
      {overdue && (
        <div style={{
          position: "absolute", top: -1, right: 12,
          background: "#EF4444", color: "#fff", fontSize: 9, fontWeight: 800,
          padding: "2px 8px", borderRadius: "0 0 6px 6px", letterSpacing: "0.05em",
        }}>OVERDUE</div>
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: task.status === "done" ? "#9CA3AF" : "#111827",
            textDecoration: task.status === "done" ? "line-through" : "none",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {task.title}
          </div>
          <div style={{ fontSize: 11, color: "#6254E8", fontWeight: 700, marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            🏢 {task.company_name}
          </div>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>

      {/* Type + Status */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        <TypeBadge type={task.type} />
        <StatusDot status={task.status} />
      </div>

      {/* Prospect score/label if available */}
      {prospect && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: scoreColor(prospect.score ?? 0) }}>
            Score {prospect.score ?? 0}
          </span>
          {prospect.label && (
            <span style={{
              fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 10,
              background: prospect.label === "HOT" ? "#FEF3C7" : prospect.label === "WARM" ? "#DCFCE7" : "#EFF6FF",
              color: prospect.label === "HOT" ? "#D97706" : prospect.label === "WARM" ? "#16A34A" : "#3B82F6",
            }}>{prospect.label}</span>
          )}
        </div>
      )}

      {/* Note */}
      {task.note && (
        <div style={{ fontSize: 11, color: "#6B7280", background: "#F9FAFB", borderRadius: 8, padding: "6px 10px", marginBottom: 10, lineHeight: 1.5 }}>
          {task.note}
        </div>
      )}

      {/* Due date */}
      <div style={{ fontSize: 11, color: overdue ? "#DC2626" : dueToday ? "#D97706" : "#9CA3AF", fontWeight: 600, marginBottom: 12 }}>
        📅 {overdue ? "Was due" : dueToday ? "Due today" : "Due"} {formatDate(task.due_date)}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {task.status !== "done" && (
          <button onClick={() => onStatusChange(task.task_id, "done")} style={{
            padding: "5px 10px", borderRadius: 7, border: "1.5px solid #A7F3D0",
            background: "#ECFDF5", color: "#059669", fontSize: 11, fontWeight: 700, cursor: "pointer",
          }}>✓ Done</button>
        )}
        {task.status === "todo" && (
          <button onClick={() => onStatusChange(task.task_id, "in_progress")} style={{
            padding: "5px 10px", borderRadius: 7, border: "1.5px solid #C4B5FD",
            background: "#EDE9FE", color: "#6254E8", fontSize: 11, fontWeight: 700, cursor: "pointer",
          }}>▶ Start</button>
        )}
        {task.status === "in_progress" && (
          <button onClick={() => onStatusChange(task.task_id, "waiting_validation")} style={{
            padding: "5px 10px", borderRadius: 7, border: "1.5px solid #FDE68A",
            background: "#FFFBEB", color: "#D97706", fontSize: 11, fontWeight: 700, cursor: "pointer",
          }}>⏳ Request validation</button>
        )}
        <button onClick={() => onReport(task)} style={{
          padding: "5px 10px", borderRadius: 7, border: "1.5px solid #EDE9FE",
          background: "#fff", color: "#6254E8", fontSize: 11, fontWeight: 700, cursor: "pointer",
        }}>📊 Report</button>
        <button onClick={() => onViewProspect(task)} style={{
          padding: "5px 10px", borderRadius: 7, border: "1.5px solid #E5E7EB",
          background: "#fff", color: "#374151", fontSize: 11, fontWeight: 700, cursor: "pointer",
        }}>👤 Prospect</button>
        {showActions && (
          <>
            <button onClick={() => onEdit(task)} style={{
              padding: "5px 10px", borderRadius: 7, border: "1.5px solid #E5E7EB",
              background: "#fff", color: "#6B7280", fontSize: 11, fontWeight: 700, cursor: "pointer",
            }}>✏️</button>
            <button onClick={() => onDelete(task.task_id)} style={{
              padding: "5px 10px", borderRadius: 7, border: "1.5px solid #FECACA",
              background: "#FEF2F2", color: "#DC2626", fontSize: 11, fontWeight: 700, cursor: "pointer",
            }}>🗑</button>
          </>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Kanban Column
// ─────────────────────────────────────────────

function KanbanColumn({ status, tasks, prospects, onStatusChange, onDelete, onEdit, onReport, onViewProspect }: {
  status: TaskStatus;
  tasks: Task[];
  prospects: Prospect[];
  onStatusChange: (id: string, s: TaskStatus) => void;
  onDelete: (id: string) => void;
  onEdit: (t: Task) => void;
  onReport: (t: Task) => void;
  onViewProspect: (t: Task) => void;
}) {
  const cfg = STATUS_CONFIG[status];
  const prospectMap = new Map(prospects.map(p => [p.company_id, p]));

  return (
    <div style={{ flex: "1 1 260px", minWidth: 240, display: "flex", flexDirection: "column" }}>
      {/* Column header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px", borderRadius: "12px 12px 0 0",
        background: cfg.bg, border: `1.5px solid ${cfg.border}`,
        borderBottom: "none",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: cfg.dot }} />
          <span style={{ fontSize: 13, fontWeight: 800, color: cfg.color }}>{cfg.label}</span>
        </div>
        <span style={{
          background: cfg.color, color: "#fff", borderRadius: 20,
          fontSize: 11, fontWeight: 800, padding: "1px 8px", minWidth: 20, textAlign: "center",
        }}>{tasks.length}</span>
      </div>

      {/* Cards */}
      <div style={{
        flex: 1, padding: "10px 6px 10px", border: `1.5px solid ${cfg.border}`,
        borderTop: `3px solid ${cfg.color}`,
        borderRadius: "0 0 12px 12px",
        background: "#F9FAFB",
        display: "flex", flexDirection: "column", gap: 10,
        minHeight: 200,
      }}>
        {tasks.length === 0 && (
          <div style={{ textAlign: "center", padding: "24px 12px", color: "#D1D5DB", fontSize: 12, fontWeight: 500 }}>
            No tasks here
          </div>
        )}
        {tasks.map(t => (
          <TaskCard
      key={t.task_id}
            task={t}
            prospect={prospectMap.get(t.company_id)}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
            onEdit={onEdit}
            onReport={onReport}
            onViewProspect={onViewProspect}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Create/Edit Modal
// ─────────────────────────────────────────────

const TASK_TYPES: TaskType[] = ["contact_company", "review_report", "prepare_pitch", "send_email", "follow_up", "ask_validation"];
const PRIORITIES: TaskPriority[] = ["low", "medium", "high", "critical"];
const STATUSES: TaskStatus[] = ["todo", "in_progress", "waiting_validation", "done"];

function TaskModal({
  open, onClose, onSave, prospects, editingTask, prefillCompanyId,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (payload: CreateTaskPayload & { task_id?: string; status?: TaskStatus }) => void;
  prospects: Prospect[];
  editingTask?: Task | null;
  prefillCompanyId?: string;
}) {
  const defaultProspect = editingTask
    ? prospects.find(p => p.company_id === editingTask.company_id)
    : prefillCompanyId
      ? prospects.find(p => p.company_id === prefillCompanyId)
      : undefined;

  const [companyId, setCompanyId] = React.useState(editingTask?.company_id ?? defaultProspect?.company_id ?? "");
  const [title, setTitle] = React.useState(editingTask?.title ?? "");
  const [type, setType] = React.useState<TaskType>(editingTask?.type ?? "contact_company");
  const [priority, setPriority] = React.useState<TaskPriority>(editingTask?.priority ?? "medium");
  const [status, setStatus] = React.useState<TaskStatus>(editingTask?.status ?? "todo");
  const [dueDate, setDueDate] = React.useState(editingTask?.due_date ?? todayISO());
  const [note, setNote] = React.useState(editingTask?.note ?? "");

  React.useEffect(() => {
    if (open) {
      setCompanyId(editingTask?.company_id ?? defaultProspect?.company_id ?? "");
      setTitle(editingTask?.title ?? "");
      setType(editingTask?.type ?? "contact_company");
      setPriority(editingTask?.priority ?? "medium");
      setStatus(editingTask?.status ?? "todo");
      setDueDate(editingTask?.due_date ?? todayISO());
      setNote(editingTask?.note ?? "");
    }
  }, [open, editingTask, defaultProspect]);

  if (!open) return null;

  const selectedProspect = prospects.find(p => p.company_id === companyId);

  const handleSave = () => {
    if (!companyId || !title.trim()) return;
    onSave({
      task_id: editingTask?.task_id,
      company_id: companyId,
      company_name: selectedProspect?.company ?? companyId,
      title: title.trim(),
      type, priority, status, due_date: dueDate, note: note.trim() || undefined,
    });
    onClose();
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box",
    padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 10,
    fontSize: 13, fontWeight: 500, fontFamily: "inherit", color: "#111827",
    background: "#FAFAFA", outline: "none",
  };
  const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 5, display: "block" };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.25)" }} />
      <div style={{
        position: "relative", background: "#fff", borderRadius: 20, padding: "32px 36px",
        width: "100%", maxWidth: 560, boxShadow: "0 24px 80px rgba(0,0,0,0.18)",
        maxHeight: "90vh", overflowY: "auto",
        animation: "fadeInUp 0.2s ease",
      }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: "#111827", marginBottom: 6 }}>
          {editingTask ? "Edit Task" : "Create Task"}
        </div>
        <div style={{ fontSize: 13, color: "#9CA3AF", marginBottom: 24 }}>
          {editingTask ? "Update this commercial action." : "Add a new sales action to your workflow."}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Company */}
          <div>
            <label style={labelStyle}>Company / Prospect *</label>
            <select value={companyId} onChange={e => setCompanyId(e.target.value)} style={inputStyle}>
              <option value="">Select a company…</option>
              {prospects.map(p => (
                <option key={p.company_id} value={p.company_id}>
                  {p.company} {p.label ? `· ${p.label}` : ""} · Score {p.score ?? 0}
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label style={labelStyle}>Task Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Contact decision-maker…"
              style={inputStyle}
              onFocus={e => (e.target.style.borderColor = "#6254E8")}
              onBlur={e => (e.target.style.borderColor = "#E5E7EB")}
            />
          </div>

          {/* Type */}
          <div>
            <label style={labelStyle}>Task Type</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {TASK_TYPES.map(t => {
                const cfg = TASK_TYPE_CONFIG[t];
                return (
                  <button key={t} onClick={() => setType(t)} style={{
                    padding: "7px 12px", borderRadius: 10, fontSize: 12, fontWeight: 700,
                    border: `1.5px solid ${type === t ? cfg.color : "#E5E7EB"}`,
                    background: type === t ? cfg.bg : "#fff", color: type === t ? cfg.color : "#6B7280",
                    cursor: "pointer",
                  }}>
                    {cfg.icon} {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 14 }}>
            {/* Priority */}
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value as TaskPriority)} style={inputStyle}>
                {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
              </select>
            </div>

            {/* Status */}
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as TaskStatus)} style={inputStyle}>
                {STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
              </select>
            </div>
          </div>

          {/* Due date */}
          <div>
            <label style={labelStyle}>Due Date</label>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={inputStyle} />
          </div>

          {/* Note */}
          <div>
            <label style={labelStyle}>Note (optional)</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
              placeholder="Add context, key contacts, next steps…"
              style={{ ...inputStyle, resize: "vertical" as const }}
              onFocus={e => (e.target.style.borderColor = "#6254E8")}
              onBlur={e => (e.target.style.borderColor = "#E5E7EB")}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 28, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{
            padding: "10px 22px", borderRadius: 10, border: "1.5px solid #E5E7EB",
            background: "#fff", color: "#374151", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>Cancel</button>
          <button onClick={handleSave} disabled={!companyId || !title.trim()} style={{
            padding: "10px 28px", borderRadius: 10, border: "none",
            background: !companyId || !title.trim() ? "#E5E7EB" : "linear-gradient(135deg,#6254E8,#8B7CF6)",
            color: !companyId || !title.trim() ? "#9CA3AF" : "#fff",
            fontSize: 13, fontWeight: 700, cursor: !companyId || !title.trim() ? "not-allowed" : "pointer",
          }}>
            {editingTask ? "Save Changes" : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

type ViewMode = "board" | "list";
type SortKey = "due_date" | "priority" | "created_at" | "company_name";

export default function Tasks() {
  const navigate = useNavigate();

  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [prospects, setProspects] = React.useState<Prospect[]>([]);
  const [loadingProspects, setLoadingProspects] = React.useState(true);
  const [prospectError, setProspectError] = React.useState<string | null>(null);

  const [viewMode, setViewMode] = React.useState<ViewMode>("board");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [prefillCompanyId, setPrefillCompanyId] = React.useState<string | undefined>();

  // Filters
  const [search, setSearch] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState<TaskStatus | "ALL">("ALL");
  const [filterType, setFilterType] = React.useState<TaskType | "ALL">("ALL");
  const [filterPriority, setFilterPriority] = React.useState<TaskPriority | "ALL">("ALL");
  const [sortBy, setSortBy] = React.useState<SortKey>("due_date");

  // Load tasks from localStorage
  const reloadTasks = React.useCallback(() => {
    setTasks(tasksService.list());
  }, []);

  React.useEffect(() => { reloadTasks(); }, [reloadTasks]);

  // Load prospects from backend
  React.useEffect(() => {
    setLoadingProspects(true);
    prospectsService.list({ limit: 100 })
      .then(data => { setProspects(data); setProspectError(null); })
      .catch(e => setProspectError(e instanceof Error ? e.message : "Failed to load prospects."))
      .finally(() => setLoadingProspects(false));
  }, []);

  // ── Prospect map ──────────────────────────
  const prospectMap = React.useMemo(() => new Map(prospects.map(p => [p.company_id, p])), [prospects]);

  // ── Stats ─────────────────────────────────
  const stats = React.useMemo(() => {
    const today = todayISO();
    return {
      total: tasks.length,
      open: tasks.filter(t => t.status !== "done").length,
      dueToday: tasks.filter(t => t.due_date === today && t.status !== "done").length,
      overdue: tasks.filter(t => t.due_date < today && t.status !== "done").length,
      highPriority: tasks.filter(t => (t.priority === "high" || t.priority === "critical") && t.status !== "done").length,
      done: tasks.filter(t => t.status === "done").length,
      waitingValidation: tasks.filter(t => t.status === "waiting_validation").length,
    };
  }, [tasks]);

  // ── Suggestions ───────────────────────────
  const suggestions = React.useMemo(() => buildSuggestions(prospects, tasks), [prospects, tasks]);

  // ── Filtered tasks ────────────────────────
  const filtered = React.useMemo(() => {
    let list = [...tasks];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || t.company_name.toLowerCase().includes(q));
    }
    if (filterStatus !== "ALL") list = list.filter(t => t.status === filterStatus);
    if (filterType !== "ALL") list = list.filter(t => t.type === filterType);
    if (filterPriority !== "ALL") list = list.filter(t => t.priority === filterPriority);

    list.sort((a, b) => {
      if (sortBy === "due_date") return a.due_date.localeCompare(b.due_date);
      if (sortBy === "priority") return PRIORITY_CONFIG[b.priority].rank - PRIORITY_CONFIG[a.priority].rank;
      if (sortBy === "created_at") return b.created_at.localeCompare(a.created_at);
      if (sortBy === "company_name") return a.company_name.localeCompare(b.company_name);
      return 0;
    });
    return list;
  }, [tasks, search, filterStatus, filterType, filterPriority, sortBy]);

  // ── Board grouping ────────────────────────
  const byStatus = (s: TaskStatus) => filtered.filter(t => t.status === s);

  // ── Handlers ──────────────────────────────
  const handleSave = (payload: CreateTaskPayload & { task_id?: string; status?: TaskStatus }) => {
    if (payload.task_id) {
      tasksService.update(payload.task_id, payload);
    } else {
      tasksService.create(payload);
    }
    reloadTasks();
  };

  const handleStatusChange = (id: string, status: TaskStatus) => {
    tasksService.update(id, { status });
    reloadTasks();
  };

  const handleDelete = (id: string) => {
    tasksService.delete(id);
    reloadTasks();
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleReport = (task: Task) => {
    if (task.company_id) navigate(`/company/${task.company_id}/report`);
    else navigate(`/company/report?name=${encodeURIComponent(task.company_name)}`);
  };

  const handleViewProspect = (task: Task) => {
    navigate(`/prospects/${task.company_id}`);
  };

  const handleCreateFromSuggestion = (s: typeof suggestions[0]) => {
    const cfg = TASK_TYPE_CONFIG[s.action];
    setPrefillCompanyId(s.prospect.company_id);
    setEditingTask(null);
    // Pre-create with type
  setModalOpen(true);
    // We'll pass prefillCompanyId and type to modal via state
  setEditingTask({ task_id: "", company_id: s.prospect.company_id, company_name: s.prospect.company,
      title: `${cfg.label} — ${s.prospect.company}`, type: s.action, status: "todo",
      priority: s.priority, due_date: todayISO(), created_at: "", updated_at: "" });
  };

  // ─────────────────────────────────────────────
  return (
    <div className="cf-tasks-page" style={{ background: "#F7F7FB", minHeight: "100vh", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        .task-row:hover { background: #F8F7FF !important; }
        .sug-card:hover { box-shadow: 0 4px 20px rgba(98,84,232,0.14) !important; transform: translateY(-1px); }
      `}</style>

      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "32px 24px 80px" }}>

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
                <span style={{ fontSize: 13 }}>⚡</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", letterSpacing: "0.06em" }}>SALES ACTION CENTER</span>
              </div>
              <h1 style={{ margin: 0, fontSize: 32, fontWeight: 900, color: "#fff", letterSpacing: "-0.5px" }}>Sales Tasks</h1>
              <p style={{ margin: "10px 0 0", fontSize: 14, color: "rgba(255,255,255,0.72)", maxWidth: 500, lineHeight: 1.6 }}>
                Turn discovery insights into clear commercial actions, follow-ups and manager validations.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button onClick={() => { setEditingTask(null); setPrefillCompanyId(undefined); setModalOpen(true); }} style={{
                background: "#fff", color: "#6254E8", border: "none", borderRadius: 10,
                padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
              }}>✦ Create Task</button>
              <button onClick={() => navigate("/prospects")} style={{
                background: "rgba(255,255,255,0.15)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.28)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>Browse Prospects</button>
              <button onClick={() => navigate("/new-discovery")} style={{
                background: "rgba(255,255,255,0.1)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.2)", borderRadius: 10,
                padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>Launch Discovery</button>
            </div>
          </div>

          {/* Hero stats */}
          <div style={{ display: "flex", gap: 28, marginTop: 24, flexWrap: "wrap" }}>
            {[
              { label: "Open", val: stats.open },
              { label: "Due Today", val: stats.dueToday },
              { label: "High Priority", val: stats.highPriority },
              { label: "Awaiting Validation", val: stats.waitingValidation },
            ].map(({ label, val }) => (
              <div key={label} style={{ color: "#fff" }}>
                <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{val}</div>
                <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2, fontWeight: 500 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── KPI CARDS ─────────────────────────── */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
          <KpiCard icon="📋" label="Total Tasks"        value={stats.total}            delay={0} />
          <KpiCard icon="🔓" label="Open"               value={stats.open}             accent="#6254E8" delay={60} />
          <KpiCard icon="📅" label="Due Today"          value={stats.dueToday}         accent="#D97706" delay={120} />
          <KpiCard icon="🚨" label="Overdue"            value={stats.overdue}          accent="#DC2626" delay={180} />
          <KpiCard icon="🔥" label="High Priority"      value={stats.highPriority}     accent="#7C3AED" delay={240} />
          <KpiCard icon="✅" label="Completed"          value={stats.done}             accent="#059669" delay={300} />
          <KpiCard icon="⏳" label="Awaiting Validation" value={stats.waitingValidation} accent="#D97706" delay={360} />
        </div>

        {/* ── PROSPECT ERROR WARNING ─────────────── */}
        {prospectError && (
          <div style={{ background: "#FEF2F2", border: "1.5px solid #FECACA", borderRadius: 12, padding: "12px 18px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 16 }}>⚠️</span>
            <span style={{ fontSize: 13, color: "#991B1B", fontWeight: 600 }}>
              Could not load prospects — company context and suggestions unavailable. {prospectError}
            </span>
          </div>
        )}

        {/* ── SUGGESTED TASKS ──────────────────── */}
        {!loadingProspects && suggestions.length > 0 && (
          <div style={{
            background: "#fff", borderRadius: 20, padding: "24px 28px", marginBottom: 24,
            boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
            border: "1px solid #EDE9FE",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#111827" }}>
                  Suggested Tasks
                  <span style={{ marginLeft: 8, background: "#EDE9FE", color: "#6254E8", borderRadius: 10, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>
                    {suggestions.length} action{suggestions.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 2 }}>Based on your real prospect data</div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {suggestions.map((s, i) => {
                const cfg = TASK_TYPE_CONFIG[s.action];
                const pcfg = PRIORITY_CONFIG[s.priority];
                return (
                  <div key={i} className="sug-card" style={{
                    background: "#FAFBFF", border: "1.5px solid #EDE9FE", borderRadius: 14,
                    padding: "16px 18px", transition: "all 0.15s ease",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#111827", flex: 1, paddingRight: 8 }}>
                        {s.prospect.company}
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 800, background: pcfg.bg, color: pcfg.color, border: `1px solid ${pcfg.border}`, borderRadius: 8, padding: "2px 8px", whiteSpace: "nowrap" }}>
                        {pcfg.label.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <TypeBadge type={s.action} />
                    </div>
                    <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 12, lineHeight: 1.5 }}>{s.reason}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => handleCreateFromSuggestion(s)} style={{
                        flex: 1, padding: "7px 10px", borderRadius: 8,
                        background: "linear-gradient(135deg,#6254E8,#8B7CF6)", color: "#fff",
                        border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer",
                      }}>
                        + Create Task
                      </button>
                      <button onClick={() => navigate(`/company/${s.prospect.company_id}/report`)} style={{
                        padding: "7px 10px", borderRadius: 8, border: "1.5px solid #EDE9FE",
                        background: "#fff", color: "#6254E8", fontSize: 11, fontWeight: 700, cursor: "pointer",
                      }}>
                        📊
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TOOLBAR ───────────────────────────── */}
        <div style={{
          background: "#fff", borderRadius: 16, padding: "14px 20px", marginBottom: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)", border: "1px solid #EDE9FE",
          display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap",
        }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 200px" }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 15, pointerEvents: "none" }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks or companies…" style={{
              width: "100%", boxSizing: "border-box", padding: "8px 10px 8px 32px",
              border: "1.5px solid #E5E7EB", borderRadius: 9, fontSize: 13, fontWeight: 500,
              fontFamily: "inherit", background: "#FAFAFA", outline: "none",
            }} onFocus={e => (e.target.style.borderColor = "#6254E8")} onBlur={e => (e.target.style.borderColor = "#E5E7EB")} />
          </div>

          {/* Status filter */}
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as TaskStatus | "ALL")} style={{
            padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
            fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
          }}>
            <option value="ALL">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
          </select>

          {/* Type filter */}
          <select value={filterType} onChange={e => setFilterType(e.target.value as TaskType | "ALL")} style={{
            padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
            fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
          }}>
            <option value="ALL">All Types</option>
            {TASK_TYPES.map(t => <option key={t} value={t}>{TASK_TYPE_CONFIG[t].label}</option>)}
          </select>

          {/* Priority filter */}
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as TaskPriority | "ALL")} style={{
            padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
            fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
          }}>
            <option value="ALL">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
          </select>

          {/* Sort */}
          <select value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)} style={{
            padding: "8px 12px", borderRadius: 9, border: "1.5px solid #E5E7EB",
            fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "inherit", cursor: "pointer", background: "#FAFAFA",
          }}>
            <option value="due_date">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="created_at">Sort: Latest</option>
            <option value="company_name">Sort: Company</option>
          </select>

          {/* View toggle */}
          <div style={{ display: "flex", border: "1.5px solid #E5E7EB", borderRadius: 9, overflow: "hidden", marginLeft: "auto" }}>
            {(["board", "list"] as const).map(v => (
              <button key={v} onClick={() => setViewMode(v)} style={{
                padding: "7px 14px", border: "none",
                background: viewMode === v ? "#6254E8" : "#fff",
                color: viewMode === v ? "#fff" : "#6B7280",
                fontSize: 12, fontWeight: 700, cursor: "pointer",
              }}>
                {v === "board" ? "⊞ Board" : "≡ List"}
              </button>
            ))}
          </div>
        </div>

        {/* ── LOADING ───────────────────────────── */}
        {loadingProspects && (
          <div>
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
            <div style={{ textAlign: "center", padding: 16, fontSize: 13, color: "#9CA3AF" }}>Loading sales tasks…</div>
          </div>
        )}

        {/* ── EMPTY ─────────────────────────────── */}
        {!loadingProspects && tasks.length === 0 && (
          <div style={{
            background: "#fff", borderRadius: 20, padding: "80px 24px", textAlign: "center",
            boxShadow: "0 2px 12px rgba(0,0,0,0.05)", border: "1px solid #EDE9FE",
          }}>
            <div style={{
              width: 80, height: 80, borderRadius: 22, margin: "0 auto 20px",
              background: "linear-gradient(135deg,#EDE9FE,#DDD6FE)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38,
            }}>✅</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#111827", marginBottom: 8 }}>No tasks yet</div>
            <div style={{ fontSize: 14, color: "#6B7280", maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.6 }}>
              Create your first sales task or generate suggested tasks from your prospects.
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <button onClick={() => { setEditingTask(null); setModalOpen(true); }} style={{
                background: "linear-gradient(135deg,#6254E8,#8B7CF6)", color: "#fff",
                border: "none", borderRadius: 10, padding: "11px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>✦ Create Task</button>
              <button onClick={() => navigate("/prospects")} style={{
                background: "#fff", color: "#6254E8", border: "1.5px solid #6254E8",
                borderRadius: 10, padding: "11px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>Browse Prospects</button>
              <button onClick={() => navigate("/new-discovery")} style={{
                background: "#fff", color: "#374151", border: "1.5px solid #E5E7EB",
                borderRadius: 10, padding: "11px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>Launch Discovery</button>
            </div>
          </div>
        )}

        {/* ── BOARD VIEW ─────────────────────────── */}
        {!loadingProspects && tasks.length > 0 && viewMode === "board" && (
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start", overflowX: "auto", paddingBottom: 16 }}>
            {(["todo", "in_progress", "waiting_validation", "done"] as const).map(s => (
              <KanbanColumn key={s} status={s} tasks={byStatus(s)} prospects={prospects}
                onStatusChange={handleStatusChange} onDelete={handleDelete}
                onEdit={handleEdit} onReport={handleReport} onViewProspect={handleViewProspect}
              />
            ))}
          </div>
        )}

        {/* ── LIST VIEW ─────────────────────────── */}
        {!loadingProspects && tasks.length > 0 && viewMode === "list" && (
          <div style={{
            background: "#fff", borderRadius: 20, overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 4px 16px rgba(98,84,232,0.06)",
            border: "1px solid #EDE9FE",
          }}>
            {/* Table header */}
            <div style={{
              display: "grid", gridTemplateColumns: "2fr 1.3fr 1.2fr 90px 100px 110px 130px",
              padding: "10px 24px", background: "#FAFBFF", borderBottom: "1px solid #F3F4F6",
            }}>
              {["Task / Company", "Type", "Status", "Priority", "Due Date", "Score", "Actions"].map(h => (
                <div key={h} style={{ fontSize: 10, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div style={{ textAlign: "center", padding: 40, color: "#9CA3AF", fontSize: 13 }}>No tasks match your filters</div>
            )}

            {filtered.map((task, idx) => {
              const p = prospectMap.get(task.company_id);
              const overdue = isOverdue(task.due_date, task.status);
              return (
                <div key={task.task_id} className="task-row" style={{
                  display: "grid", gridTemplateColumns: "2fr 1.3fr 1.2fr 90px 100px 110px 130px",
                  padding: "14px 24px", alignItems: "center",
                  borderBottom: idx < filtered.length - 1 ? "1px solid #F3F4F6" : "none",
                  background: overdue ? "#FFF9F9" : "#fff",
                }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      textDecoration: task.status === "done" ? "line-through" : "none", textDecorationColor: task.status === "done" ? "#9CA3AF" : "#111827" }}>
                      {task.title}
                    </div>
                    <div style={{ fontSize: 11, color: "#6254E8", fontWeight: 700, marginTop: 2 }}>🏢 {task.company_name}</div>
                    {task.note && <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.note}</div>}
                  </div>
                  <div><TypeBadge type={task.type} /></div>
                  <div><StatusDot status={task.status} /></div>
                  <div><PriorityBadge priority={task.priority} /></div>
                  <div style={{ fontSize: 12, color: overdue ? "#DC2626" : "#374151", fontWeight: overdue ? 700 : 500 }}>
                    {overdue && "⚠️ "}{formatDate(task.due_date)}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: scoreColor(p?.score ?? 0) }}>
                    {p ? `${p.score}` : "—"}
                    {p?.label && <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 800,
                      background: p.label === "HOT" ? "#FEF3C7" : p.label === "WARM" ? "#DCFCE7" : "#EFF6FF",
                      color: p.label === "HOT" ? "#D97706" : p.label === "WARM" ? "#16A34A" : "#3B82F6",
                      borderRadius: 8, padding: "1px 6px" }}>{p.label}</span>}
                  </div>
                  <div style={{ display: "flex", gap: 5 }}>
                    {task.status !== "done" && (
                      <button onClick={() => handleStatusChange(task.task_id, "done")} style={{
                        padding: "5px 8px", borderRadius: 7, border: "1.5px solid #A7F3D0",
                        background: "#ECFDF5", color: "#059669", fontSize: 11, fontWeight: 700, cursor: "pointer",
                      }}>✓</button>
                    )}
                    <button onClick={() => handleReport(task)} style={{
                      padding: "5px 8px", borderRadius: 7, border: "1.5px solid #EDE9FE",
                      background: "#fff", color: "#6254E8", fontSize: 11, fontWeight: 700, cursor: "pointer",
                    }}>📊</button>
                    <button onClick={() => handleEdit(task)} style={{
                      padding: "5px 8px", borderRadius: 7, border: "1.5px solid #E5E7EB",
                      background: "#fff", color: "#6B7280", fontSize: 11, cursor: "pointer",
                    }}>✏️</button>
                    <button onClick={() => handleDelete(task.task_id)} style={{
                      padding: "5px 8px", borderRadius: 7, border: "1.5px solid #FECACA",
                      background: "#FEF2F2", color: "#DC2626", fontSize: 11, cursor: "pointer",
                    }}>🗑</button>
                  </div>
                </div>
              );
            })}

            <div style={{ padding: "12px 24px", background: "#FAFBFF", borderTop: "1px solid #F3F4F6", display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: "#9CA3AF" }}>{filtered.length} of {tasks.length} tasks</span>
              <button onClick={() => { setEditingTask(null); setModalOpen(true); }} style={{
                background: "none", border: "none", color: "#6254E8", fontSize: 12, fontWeight: 700, cursor: "pointer",
              }}>✦ Create Task →</button>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL ─────────────────────────────── */}
      <TaskModal
      open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); setPrefillCompanyId(undefined); }}
        onSave={handleSave}
        prospects={prospects}
        editingTask={editingTask}
        prefillCompanyId={prefillCompanyId}
      />
    </div>
  );
}
