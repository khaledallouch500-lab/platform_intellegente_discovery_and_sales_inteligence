/**
 * Watchlist.ts - Types pour la Watchlist consultant
 * Stockage temporaire localStorage, remplaçable par API backend.
 */

export type WatchlistStatus =
  | "priority"
  | "strategic"
  | "review_later"
  | "warm_to_hot";

export type WatchlistEntry = {
  company_id: string;
  note: string;
  priority: boolean;
  status: WatchlistStatus;
  added_at: string; // ISO string
};

export type WatchlistEntryUpdate = Partial<
  Omit<WatchlistEntry, "company_id" | "added_at">
>;
