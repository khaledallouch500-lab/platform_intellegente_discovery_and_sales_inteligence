// src/types/Task.ts
export type TaskType =
  | "contact_company"
  | "review_report"
  | "prepare_pitch"
  | "send_email"
  | "follow_up"
  | "ask_validation";

export type TaskStatus =
  | "todo"
  | "in_progress"
  | "waiting_validation"
  | "done";

export type TaskPriority = "low" | "medium" | "high" | "critical";

export type Task = {
  task_id: string;
  company_id: string;
  company_name: string;     // denormalized for display without re-fetching
  title: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string;         // ISO date YYYY-MM-DD
  note?: string;
  created_at: string;       // ISO
  updated_at: string;       // ISO
};

export const TASK_TYPE_CONFIG: Record<TaskType, { label: string; icon: string; color: string; bg: string; border: string; description: string }> = {
  contact_company:  { label: "Contact Company",      icon: "📞", color: "#6254E8", bg: "#EDE9FE", border: "#C4B5FD", description: "Direct prospecting outreach" },
  review_report:    { label: "Review Report",         icon: "📊", color: "#0891B2", bg: "#E0F2FE", border: "#BAE6FD", description: "Analyze the Company Report" },
  prepare_pitch:    { label: "Prepare Pitch",         icon: "🎯", color: "#059669", bg: "#ECFDF5", border: "#A7F3D0", description: "Build commercial argument" },
  send_email:       { label: "Send Email",            icon: "✉️",  color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE", description: "Email outreach to prospect" },
  follow_up:        { label: "Follow Up",             icon: "🔁", color: "#D97706", bg: "#FFFBEB", border: "#FDE68A", description: "Commercial follow-up / relance" },
  ask_validation:   { label: "Ask Validation",        icon: "✅", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA", description: "Request manager approval" },
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string; border: string; rank: number }> = {
  low:      { label: "Low",      color: "#6B7280", bg: "#F9FAFB", border: "#E5E7EB", rank: 1 },
  medium:   { label: "Medium",   color: "#D97706", bg: "#FFFBEB", border: "#FDE68A", rank: 2 },
  high:     { label: "High",     color: "#DC2626", bg: "#FEF2F2", border: "#FECACA", rank: 3 },
  critical: { label: "Critical", color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE", rank: 4 },
};

export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  todo:               { label: "To Do",              color: "#6B7280", bg: "#F9FAFB", border: "#E5E7EB", dot: "#D1D5DB" },
  in_progress:        { label: "In Progress",        color: "#6254E8", bg: "#EDE9FE", border: "#C4B5FD", dot: "#6254E8" },
  waiting_validation: { label: "Waiting Validation", color: "#D97706", bg: "#FFFBEB", border: "#FDE68A", dot: "#F59E0B" },
  done:               { label: "Done",               color: "#059669", bg: "#ECFDF5", border: "#A7F3D0", dot: "#10B981" },
};
