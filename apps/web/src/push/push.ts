import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import { isIos, isStandalone } from '@/lib/install';

export type PushSupport = 'ok' | 'unsupported' | 'install-first' | 'not-configured';

export function pushSupport(): PushSupport {
  if (!env.success || !env.data.VITE_VAPID_PUBLIC_KEY) return 'not-configured';
  if (isIos() && !isStandalone()) return 'install-first';
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return 'unsupported';
  }
  return 'ok';
}

function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.ready;
}

/** This device's current subscription, if any. */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'ok') return null;
  return (await registration()).pushManager.getSubscription();
}

/**
 * Asks for permission (only called from a tap), subscribes this device and stores it for the
 * member's couple. Returns 'denied' when notifications are blocked, 'off' when the prompt was
 * closed without an answer.
 */
export async function turnOn(coupleId: string): Promise<'on' | 'off' | 'denied' | 'error'> {
  if (!supabase || !env.success) return 'error';
  const permission = await Notification.requestPermission();
  // Closing the prompt without answering leaves it "default": the member can try again.
  if (permission === 'denied') return 'denied';
  if (permission !== 'granted') return 'off';
  try {
    const reg = await registration();
    const subscription =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(env.data.VITE_VAPID_PUBLIC_KEY),
      }));
    const json = subscription.toJSON();
    const p256dh = json.keys?.p256dh;
    const auth = json.keys?.auth;
    if (!json.endpoint || !p256dh || !auth) return 'error';
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return 'error';
    // Registering the same browser again replaces its row.
    await supabase.from('push_subscriptions').delete().eq('endpoint', json.endpoint);
    const { error } = await supabase.from('push_subscriptions').insert({
      user_id: user.user.id,
      couple_id: coupleId,
      endpoint: json.endpoint,
      p256dh,
      auth,
    });
    return error ? 'error' : 'on';
  } catch {
    return 'error';
  }
}

/** Unsubscribes this device and deletes its row. */
export async function turnOff(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await supabase?.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
  await subscription.unsubscribe();
}

export type TestResult = { sent: number } | 'too-soon' | 'not-configured' | 'error';

/** Asks the server to send a test notification to the member's own devices. */
export async function sendTest(): Promise<TestResult> {
  if (!supabase) return 'error';
  const { data, error } = await supabase.functions.invoke<{ sent: number; removed: number }>(
    'send-test-push',
    { body: {} },
  );
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    if (status === 429) return 'too-soon';
    return status === 503 ? 'not-configured' : 'error';
  }
  return data ? { sent: data.sent } : 'error';
}
