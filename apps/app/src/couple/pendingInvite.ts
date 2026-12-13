import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * An invite code from a link opened before sign-in, kept until the join screen uses it.
 * Cleared when joining succeeds or is refused, and on sign-out.
 */
const KEY = 'invite.pendingCode';
/** Longer than any real code with separators; anything longer is not worth keeping. */
const MAX_LENGTH = 20;

export async function savePendingCode(code: string): Promise<void> {
  await AsyncStorage.setItem(KEY, code.slice(0, MAX_LENGTH));
}

export async function loadPendingCode(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function clearPendingCode(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Nothing to do: a stale code only pre-fills the join screen.
  }
}
