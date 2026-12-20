/**
 * An invite code from a link opened before joining, kept in this browser until the join
 * screen uses it. Cleared after a join attempt and on sign-out.
 */
const KEY = 'invite.pendingCode';
/** Longer than any real code with separators; anything longer is not worth keeping. */
const MAX_LENGTH = 20;

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function savePendingCode(code: string): void {
  try {
    storage()?.setItem(KEY, code.slice(0, MAX_LENGTH));
  } catch {
    // Storage full or blocked: the person can still type the code.
  }
}

export function loadPendingCode(): string | null {
  try {
    return storage()?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

export function clearPendingCode(): void {
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to do: a stale code only pre-fills the join screen.
  }
}
