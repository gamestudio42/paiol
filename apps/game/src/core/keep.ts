/** Marks the window that plays now. The last one to open is the one that keeps what is done. */
const TURN = 'paiol.window';
const me = Math.random().toString(36).slice(2);
try {
  localStorage.setItem(TURN, me);
} catch {
  // Without a place to keep things there is nothing to fight over.
}

/** Whether this window is still the one that may write. */
export function isMine(): boolean {
  try {
    return (localStorage.getItem(TURN) ?? me) === me;
  } catch {
    return true;
  }
}

/** The copies kept in this browser. Private windows may refuse; the game goes on without them. */
export function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** False when it was not kept: a private window, or no room left. */
export function write(key: string, value: unknown): boolean {
  if (!isMine()) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function forget(key: string): void {
  if (!isMine()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // It was never kept.
  }
}
