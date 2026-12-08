/**
 * The Ask panel's saved spoiler setting (how far the reader has played), kept in localStorage
 * per browser. Storage errors (private mode, blocked storage) are ignored.
 */

const STORAGE_KEY = 'fw-ask-v1';

/** The saved part (1-3), or 1 when nothing valid is saved. */
export function loadSavedPart(): number {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object' && 'part' in saved) {
      const part = Number(saved.part);
      if (part >= 1 && part <= 3) return part;
    }
  } catch {
    // ignore unreadable storage
  }
  return 1;
}

/** Saves the part. */
export function savePart(part: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ part }));
  } catch {
    // ignore unwritable storage
  }
}
