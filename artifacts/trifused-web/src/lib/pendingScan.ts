const STORAGE_KEY = "vibe2a_pending_scan";
const MAX_AGE_MS = 30 * 60 * 1000;

export interface PendingScan {
  shareToken?: string;
  url?: string;
  savedAt: number;
}

export function savePendingScan(scan: { shareToken?: string | null; url?: string | null }): void {
  if (!scan.shareToken && !scan.url) return;
  try {
    const payload: PendingScan = {
      shareToken: scan.shareToken || undefined,
      url: scan.url || undefined,
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

export function readPendingScan(): PendingScan | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingScan;
    if (!parsed || typeof parsed.savedAt !== "number" || Date.now() - parsed.savedAt > MAX_AGE_MS) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingScan(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
