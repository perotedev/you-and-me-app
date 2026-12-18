import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import { invoke } from './invoke';

/** The couple's connected Google Drive, as members see it (no tokens, no folder). */
export interface CoupleDrive {
  connectedBy: string | null;
}

/** Undefined while loading or when it could not be read; null when no Drive is connected. */
export async function fetchDrive(coupleId: string): Promise<CoupleDrive | null | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('drive_connections')
    .select('connected_by')
    .eq('couple_id', coupleId)
    .eq('status', 'connected')
    .maybeSingle();
  if (error) return undefined;
  return data ? { connectedBy: data.connected_by } : null;
}

/**
 * The couple's storage destination. Read again when the screen gains focus and when the app
 * or tab comes back to the foreground, which is how a connection made in Google's page shows
 * up (no deep link needed).
 */
export function useCoupleDrive(coupleId: string | undefined) {
  const [drive, setDrive] = useState<CoupleDrive | null | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!coupleId) return;
    const next = await fetchDrive(coupleId);
    if (next !== undefined) setDrive(next);
  }, [coupleId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    if (Platform.OS !== 'web') return () => subscription.remove();
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      subscription.remove();
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  return { drive, refresh };
}

/** Opens Google's consent page for the caller's own Drive. Throws StorageError. */
export async function startDriveConnection(): Promise<void> {
  const { url } = await invoke<{ url: string }>('drive-connect', { action: 'start' });
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener');
    return;
  }
  await WebBrowser.openBrowserAsync(url);
}

/** Disconnects the Drive the caller connected. Throws StorageError. */
export async function disconnectDrive(): Promise<void> {
  await invoke<{ disconnected: true }>('drive-connect', { action: 'disconnect' });
}
