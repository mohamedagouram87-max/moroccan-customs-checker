import { SavedCheck } from "@/types/customs";

const STORAGE_KEY = "diwana_checker_history_v1";
const MAX_ITEMS = 25;

export function loadSavedChecks(): SavedCheck[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCheckToHistory(item: SavedCheck): SavedCheck[] {
  const existing = loadSavedChecks();
  const updated = [item, ...existing.filter((x) => x.id !== item.id)].slice(
    0,
    MAX_ITEMS
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // If quota is exceeded, drop thumbnails from older entries and retry
    const slim = updated.map((entry, idx) =>
      idx > 5 ? { ...entry, thumbnail: null } : entry
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // Ignore storage error if browser blocks localStorage
    }
  }
  return updated;
}

export function deleteSavedCheck(id: string): SavedCheck[] {
  const updated = loadSavedChecks().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function clearSavedChecks(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
