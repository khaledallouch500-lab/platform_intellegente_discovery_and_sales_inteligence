// src/types/Inbox.ts
export type NotificationType =
  | "job_completed"
  | "job_failed"
  | "hot_prospect"
  | "internal_message"
  | "manager_assignment";

export type NotificationPriority = "critical" | "high" | "medium" | "low";

export type NotificationStatus = "unread" | "read" | "archived";

export type InboxNotification = {
  notification_id: string;
  type: NotificationType;
  title: string;
  message: string;
  status: NotificationStatus;
  priority: NotificationPriority;
  related_company_id?: string;
  related_company_name?: string;
  related_job_id?: string;
  action_url?: string;
  created_at: string;   // ISO
  read_at?: string;     // ISO
  // Extra context for display (not persisted) ?? meta?: Record<string, string | number | undefined>;
};

export const NOTIF_TYPE_CONFIG: Record<NotificationType, {
  label: string; icon: string; color: string; bg: string; border: string;
}> = {
  job_completed:      { label: "Job Completed",      icon: "✅", color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  job_failed:         { label: "Pipeline Error",     icon: "💥", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
  hot_prospect:       { label: "HOT Prospect",       icon: "🔥", color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  internal_message:   { label: "Internal Message",   icon: "💬", color: "#6254E8", bg: "#EDE9FE", border: "#C4B5FD" },
  manager_assignment: { label: "Manager Assignment", icon: "📋", color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
};

export const PRIORITY_CONFIG: Record<NotificationPriority, {
  label: string; color: string; bg: string; border: string;
}> = {
  critical: { label: "Critical", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
  high:     { label: "High",     color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  medium:   { label: "Medium",   color: "#6254E8", bg: "#EDE9FE", border: "#C4B5FD" },
  low:      { label: "Low",      color: "#9CA3AF", bg: "#F9FAFB", border: "#E5E7EB" },
};