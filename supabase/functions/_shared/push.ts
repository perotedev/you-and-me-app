// Web push sending shared by send-test-push and send-celebrations. Never logs endpoints,
// keys or payloads: callers log counts only.
import webpush from 'web-push';

export interface PushRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushPayload {
  title: string;
  body: string;
  /** Path the notification opens, on the web app's origin. */
  url: string;
}

export interface PushResult {
  /** Devices that accepted the notification. */
  sent: number;
  /** Ids of the subscriptions the push service no longer knows (404/410). */
  gone: string[];
  /** Devices that failed for another reason. */
  failed: number;
}

/** Sets the VAPID details from the environment; false when any of them is missing. */
export function configurePush(): boolean {
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT');
  if (!publicKey || !privateKey || !subject) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

/** Sends one payload to each subscription in parallel. Call `configurePush` first. */
export async function sendToSubscriptions(
  rows: PushRow[],
  payload: PushPayload,
  ttlSeconds: number,
): Promise<PushResult> {
  const body = JSON.stringify(payload);
  const result: PushResult = { sent: 0, gone: [], failed: 0 };
  await Promise.all(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          body,
          { TTL: ttlSeconds },
        );
        result.sent += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) result.gone.push(row.id);
        else result.failed += 1;
      }
    }),
  );
  return result;
}
