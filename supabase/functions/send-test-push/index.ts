// send-test-push (PWA preview): sends a test notification to the caller's own devices.
// Subscriptions the push service no longer knows (404/410) are deleted.
// Logs counts only: never endpoints, keys or tokens.
import webpush from 'web-push';
import { z } from 'zod';

import { caller, preflight, readJson, reply } from '../_shared/http.ts';
import pushTest from '../_shared/push-test.json' with { type: 'json' };

const bodySchema = z.object({}).strict();

/** One test per person every 30 seconds (per function instance). */
const MIN_INTERVAL_MS = 30_000;
const lastSent = new Map<string, number>();

type Locale = keyof typeof pushTest;

function strings(locale: unknown) {
  return typeof locale === 'string' && locale in pushTest
    ? pushTest[locale as Locale]
    : pushTest.en;
}

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { user, admin } = who;

  const body = await readJson(request);
  if (!bodySchema.safeParse(body ?? {}).success) return reply(400, { error: 'invalid_input' });

  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT');
  if (!publicKey || !privateKey || !subject) return reply(503, { error: 'not_configured' });

  const now = Date.now();
  if (now - (lastSent.get(user.id) ?? 0) < MIN_INTERVAL_MS) {
    return reply(429, { error: 'too_soon' });
  }
  lastSent.set(user.id, now);

  const [rows, profile] = await Promise.all([
    admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', user.id),
    admin.from('profiles').select('locale').eq('id', user.id).maybeSingle(),
  ]);
  if (rows.error) return reply(500, { error: 'generic' });

  const text = strings(profile.data?.locale);
  const payload = JSON.stringify({ title: text.title, body: text.body, url: '/' });
  webpush.setVapidDetails(subject, publicKey, privateKey);

  let sent = 0;
  const gone: string[] = [];
  await Promise.all(
    (rows.data ?? []).map(async (row) => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          payload,
          { TTL: 60 },
        );
        sent += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(row.id);
      }
    }),
  );

  if (gone.length > 0) await admin.from('push_subscriptions').delete().in('id', gone);
  console.log(
    `send-test-push: ${sent} sent, ${gone.length} removed, ${rows.data?.length ?? 0} total`,
  );
  return reply(200, { sent, removed: gone.length });
});
