/**
 * watchlist.service.ts — Service Watchlist (localStorage temporaire)
 *
 * ⚠️  TEMPORARY: Stocke les métadonnées watchlist en localStorage.
 * Pour migrer vers une vraie API backend, remplacer les fonctions
 * ci-dessous par des appels `apiClient.get/post/put/delete`.
 * Les données prospects continuent de venir de prospectsService.list().
 */

import type { WatchlistEntry, WatchlistEntryUpdate, WatchlistStatus } from "../types/Watchlist";

const STORAGE_KEY = "confoline_watchlist_v1";

// ─── Internal helpers ────────────────────────────────────────────────────────

function readAll(): WatchlistEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WatchlistEntry[];
  } catch {
    return [];
  }
}

function writeAll(entries: WatchlistEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const watchlistService = {
  /** Returns all watchlist entries (metadata only, no prospect details). */
  getWatchlist(): WatchlistEntry[] {
    return readAll();
  },

  /** Returns true if a company_id is already in the watchlist. */
  isWatchlisted(company_id: string): boolean {
    return readAll().some((e) => e.company_id === company_id);
  },

  /**
   * Adds a company to the watchlist.
   * Does nothing if already present (idempotent).
   */
  addToWatchlist(
    company_id: string,
    options: {
      status?: WatchlistStatus;
      note?: string;
      priority?: boolean;
    } = {}
  ): WatchlistEntry {
    const entries = readAll();
    const existing = entries.find((e) => e.company_id === company_id);
    if (existing) return existing;

    const newEntry: WatchlistEntry = {
      company_id,
      note: options.note ?? "",
      priority: options.priority ?? false,
      status: options.status ?? "review_later",
      added_at: new Date().toISOString(),
    };

    writeAll([...entries, newEntry]);
    return newEntry;
  },

  /** Removes a company from the watchlist. */
  removeFromWatchlist(company_id: string): void {
    const entries = readAll().filter((e) => e.company_id !== company_id);
    writeAll(entries);
  },

  /** Updates the personal note for a company. */
  updateNote(company_id: string, note: string): void {
    const entries = readAll().map((e) =>
      e.company_id === company_id ? { ...e, note } : e
    );
    writeAll(entries);
  },

  /** Toggles the priority flag for a company. */
  togglePriority(company_id: string): void {
    const entries = readAll().map((e) =>
      e.company_id === company_id ? { ...e, priority: !e.priority } : e
    );
    writeAll(entries);
  },

  /** Updates the watchlist status for a company. */
  updateStatus(company_id: string, status: WatchlistStatus): void {
    const entries = readAll().map((e) =>
      e.company_id === company_id ? { ...e, status } : e
    );
    writeAll(entries);
  },

  /** Partial update of any watchlist entry fields. */
  updateEntry(company_id: string, patch: WatchlistEntryUpdate): void {
    const entries = readAll().map((e) =>
      e.company_id === company_id ? { ...e, ...patch } : e
    );
    writeAll(entries);
  },
};
