// send-test-push (PWA preview): sends a test notification to the caller's own devices.
// Subscriptions the push service no longer knows (404/410) are deleted.
// Logs counts only: never endpoints, keys or tokens.
import { z } from 'zod';

import { caller, preflight, readJson, reply } from '../_shared/http.ts';
import { configurePush, sendToSubscriptions } from '../_shared/push.ts';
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

  if (!configurePush()) return reply(503, { error: 'not_configured' });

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
  const { sent, gone } = await sendToSubscriptions(
    rows.data ?? [],
    { title: text.title, body: text.body, url: '/' },
    60,
  );

  if (gone.length > 0) await admin.from('push_subscriptions').delete().in('id', gone);
  console.log(
    `send-test-push: ${sent} sent, ${gone.length} removed, ${rows.data?.length ?? 0} total`,
  );
  return reply(200, { sent, removed: gone.length });
});
