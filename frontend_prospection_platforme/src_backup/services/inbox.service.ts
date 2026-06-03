// src/services/inbox.service.ts
// Manual notifications (internal messages, manager assignments) stored in localStorage.
// Derived notifications (job_completed, job_failed, hot_prospect) are generated at
// read-time from real backend data and merged with manual ones.
// When a backend Inbox API becomes available, replace the persistence layer while
// keeping the same interface.

import type { InboxNotification, NotificationType, NotificationPriority } from "../types/Inbox";
import type { Job } from "../types/Job";
import type { Prospect } from "../types/Prospect";

const STORAGE_KEY = "confoline_inbox_v1";
// Track which derived notification IDs the user has explicitly read/archived
  const DERIVED_READ_KEY = "confoline_inbox_derived_read_v1";

// ─── Persistence helpers ─────────────────────────────────────────────────────

function loadManual(): InboxNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as InboxNotification[]) : [];
  } catch { return []; }
}

function persistManual(items: InboxNotification[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* quota */ }
}

function loadDerivedReadSet(): Set<string> {
  try {
    const raw = localStorage.getItem(DERIVED_READ_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch { return new Set(); }
}

function saveDerivedReadSet(ids: Set<string>): void {
  try { localStorage.setItem(DERIVED_READ_KEY, JSON.stringify([...ids])); } catch { /* quota */ }
}

function now(): string { return new Date().toISOString(); }
function uid(): string { return crypto.randomUUID(); }

// ─── Derived notification builders ──────────────────────────────────────────

function extractDomain(url?: string): string {
  if (!url) return "unknown";
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url.replace(/https?:\/\//, "").split("/")[0]; }
}

function formatDuration(s?: number): string {
  if (s == null) return "";
  if (s < 60) return ` in ${Math.round(s)}s`;
  return ` in ${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

export function buildJobNotifications(jobs: Job[], readSet: Set<string>): InboxNotification[] {
  const notifs: InboxNotification[] = [];

  for (const job of jobs) {
    if (job.status === "DONE") {
      const id = `derived:job_done:${job.id}`;
      const company = job.result?.company;
      notifs.push({
        notification_id: id,
        type: "job_completed",
        title: `Discovery completed — ${extractDomain(job.url)}`,
        message: company
          ? `Company detected: ${company}. Report is ready to open.`
          : `Analysis finished${formatDuration(job.duration_s)}. No company matched.`,
        status: readSet.has(id) ? "read" : "unread",
        priority: "medium",
        related_company_id: job.result?.company_id?.toString(),
        related_company_name: company,
        related_job_id: job.id?.toString(),
        action_url: job.result?.company_id
          ? `/company/${job.result.company_id}/report`
          : job.result?.company
            ? `/company/report?name=${encodeURIComponent(job.result.company)}`
            : "/history",
        created_at: job.finished_at ?? job.created_at,
        read_at: readSet.has(id) ? now() : undefined,
        meta: {
          url: job.url,
          duration_s: job.duration_s,
          score: job.result?.score,
        },
      });
    } else if (job.status === "FAILED") {
      const id = `derived:job_failed:${job.id}`;
      notifs.push({
        notification_id: id,
        type: "job_failed",
        title: `Pipeline error — ${extractDomain(job.url)}`,
        message: job.error ?? "An error occurred during pipeline execution.",
        status: readSet.has(id) ? "read" : "unread",
        priority: "critical",
        related_job_id: job.id?.toString(),
        action_url: "/pipeline-monitor",
        created_at: job.finished_at ?? job.created_at,
        read_at: readSet.has(id) ? now() : undefined,
        meta: { url: job.url, error: job.error ?? undefined, duration_s: job.duration_s },
      });
    }
  }

  return notifs;
}

export function buildProspectNotifications(prospects: Prospect[], readSet: Set<string>): InboxNotification[] {
  return prospects
    .filter(p => p.label === "HOT")
    .map(p => {
      const id = `derived:hot_prospect:${p.company_id}`;
      const signals = p.nb_signals_total != null ? ` · ${p.nb_signals_total} signals` : "";
      const service = p.recommended_service ? ` · Recommended: ${p.recommended_service}` : "";
      return {
        notification_id: id,
        type: "hot_prospect" as const,
        title: `HOT Prospect detected — ${p.company}`,
        message: `Score ${p.score ?? 0}${signals}${service}. Immediate action recommended.`,
        status: (readSet.has(id) ? "read" : "unread") as "read" | "unread",
        priority: "high" as const,
        related_company_id: p.company_id,
        related_company_name: p.company,
        action_url: `/company/${p.company_id}/report`,
        created_at: p.updatedAt ?? now(),
        read_at: readSet.has(id) ? now() : undefined,
        meta: {
          score: p.score,
          nb_signals_total: p.nb_signals_total,
          recommended_service: p.recommended_service ?? undefined,
          cluster_label: p.cluster_label ?? undefined,
        },
      };
    });
}

// ─── Public service ──────────────────────────────────────────────────────────

export const inboxService = {
  /** Merge derived (from real data) + manual (localStorage) notifications */
  merge(
    jobs: Job[],
    prospects: Prospect[],
  ): InboxNotification[] {
    const readSet = loadDerivedReadSet();
    const derived = [
      ...buildJobNotifications(jobs, readSet),
      ...buildProspectNotifications(prospects, readSet),
    ];
    const manual = loadManual();
    // Deduplicate by id, derived first
  const seen = new Set<string>();
    const all: InboxNotification[] = [];
    for (const n of [...derived, ...manual]) {
      if (!seen.has(n.notification_id)) {
        seen.add(n.notification_id);
        all.push(n);
      }
    }
    return all.sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  markRead(id: string): void {
    if (id.startsWith("derived:")) {
      const s = loadDerivedReadSet();
      s.add(id);
      saveDerivedReadSet(s);
    } else {
      const items = loadManual();
      const idx = items.findIndex(n => n.notification_id === id);
      if (idx !== -1) { items[idx].status = "read"; items[idx].read_at = now(); persistManual(items); }
    }
  },

  markUnread(id: string): void {
    if (id.startsWith("derived:")) {
      const s = loadDerivedReadSet();
      s.delete(id);
      saveDerivedReadSet(s);
    } else {
      const items = loadManual();
      const idx = items.findIndex(n => n.notification_id === id);
      if (idx !== -1) { items[idx].status = "unread"; items[idx].read_at = undefined; persistManual(items); }
    }
  },

  markAllRead(notifications: InboxNotification[]): void {
    const derivedIds = notifications.filter(n => n.notification_id.startsWith("derived:")).map(n => n.notification_id);
    if (derivedIds.length) {
      const s = loadDerivedReadSet();
      derivedIds.forEach(id => s.add(id));
      saveDerivedReadSet(s);
    }
    const manual = loadManual();
    let changed = false;
    for (const item of manual) {
      if (item.status === "unread") { item.status = "read"; item.read_at = now(); changed = true; }
    }
    if (changed) persistManual(manual);
  },

  delete(id: string): void {
    if (!id.startsWith("derived:")) {
      const items = loadManual().filter(n => n.notification_id !== id);
      persistManual(items);
    }
    // Derived notifications can't be truly deleted — just mark read ?? else { inboxService.markRead(id); }
  },

  createManual(payload: {
    type: NotificationType;
    title: string;
    message: string;
    priority?: NotificationPriority;
    related_company_id?: string;
    related_company_name?: string;
    action_url?: string;
  }): InboxNotification {
    const notif: InboxNotification = {
      notification_id: uid(),
      type: payload.type,
      title: payload.title,
      message: payload.message,
      status: "unread",
      priority: payload.priority ?? "medium",
      related_company_id: payload.related_company_id,
      related_company_name: payload.related_company_name,
      action_url: payload.action_url,
      created_at: now(),
    };
    const items = loadManual();
    items.unshift(notif);
    persistManual(items);
    return notif;
  },
};