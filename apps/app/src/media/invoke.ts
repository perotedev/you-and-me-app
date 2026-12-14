import { supabase } from '@/lib/supabase';

import { StorageError } from './storage';

/** Calls a media or Drive function; its `{ error: code }` answers become StorageError. */
export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new StorageError('generic');
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) {
    let code = 'generic';
    const response = (error as { context?: unknown }).context;
    if (response instanceof Response) {
      const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
      if (typeof payload?.error === 'string') code = payload.error;
    }
    throw new StorageError(code);
  }
  if (!data) throw new StorageError('generic');
  return data;
}
