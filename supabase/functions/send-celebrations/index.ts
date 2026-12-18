// send-celebrations: the daily celebration e-mail. Called hourly by pg_cron (see migration
// 20261218120000_celebrations.sql), not by users.
//
// Exception to "Edge Functions verify the user's JWT": there is no user. The function is
// deployed with verify_jwt = false and accepts only the bearer token CELEBRATION_SECRET. It
// takes no input. Never log names, addresses, dates or ids: only counts.
//
// For each recipient whose local time is 9:00 or later and who has not had today's e-mail,
// it computes the day's celebrations with the shared module (the same the app uses) and,
// when there are any, records the e-mail and sends it. A failed send removes the record so
// the next hour retries.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import {
  type Celebration,
  type CelebrationInput,
  celebrationsOn,
} from '../_shared/celebrations.ts';
import catalog from '../_shared/celebrations-email.json' with { type: 'json' };
import { deliver, type Email, escapeHtml, interpolate, sameSecret } from '../_shared/email.ts';

type Locale = keyof typeof catalog;
type Strings = (typeof catalog)['en'];

const SEND_FROM_HOUR = 9;
const KEEP_LOG_DAYS = 60;

interface Recipient {
  user_id: string;
  email: string;
  locale: string;
  time_zone: string;
  country: string | null;
  celebrate_monthiversary: boolean;
  couple_id: string;
}

type CoupleData = Pick<CelebrationInput, 'chapters' | 'milestones' | 'moments'>;

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** The local date (`YYYY-MM-DD`) and hour in `timeZone`, or null for an unknown zone. */
function localNow(now: Date, timeZone: string): { date: string; hour: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return { date: `${part('year')}-${part('month')}-${part('day')}`, hour: Number(part('hour')) };
  } catch {
    return null;
  }
}

async function loadCouple(admin: SupabaseClient, coupleId: string): Promise<CoupleData> {
  const [chapters, milestones, moments] = await Promise.all([
    admin.from('chapters').select('id, kind, title, started_on').eq('couple_id', coupleId),
    admin.from('milestones').select('id, kind, title, happened_on').eq('couple_id', coupleId),
    admin.from('moments').select('id, title, happened_on').eq('couple_id', coupleId),
  ]);
  if (chapters.error || milestones.error || moments.error) throw new Error('load');
  return {
    chapters: chapters.data.map((c) => ({
      id: c.id,
      kind: c.kind,
      title: c.title,
      startedOn: c.started_on,
    })),
    milestones: milestones.data.map((m) => ({
      id: m.id,
      kind: m.kind,
      title: m.title,
      happenedOn: m.happened_on,
    })),
    moments: moments.data.map((m) => ({ id: m.id, title: m.title, happenedOn: m.happened_on })),
  };
}

/** One celebration as a line of text, as the app shows it. */
function lineOf(item: Celebration, strings: Strings, locale: string): string {
  const plural = (key: 'anniversary' | 'monthiversary' | 'days' | 'onThisDay', count: number) =>
    strings.lines[
      `${key}_${new Intl.PluralRules(locale).select(count) === 'one' ? 'one' : 'other'}`
    ];
  const entry = item.entry;
  const kinds: Record<string, string> =
    entry?.table === 'chapter' ? strings.chapterKinds : strings.milestoneKinds;
  const name = entry ? (entry.title ?? kinds[entry.kind ?? ''] ?? '') : '';
  const count = item.count ?? 0;
  switch (item.type) {
    case 'couplesDay':
      return item.country === 'BR'
        ? strings.lines.couplesDayBrazil
        : strings.lines.couplesDayValentine;
    case 'days':
      return interpolate(plural('days', count), {
        formatted: new Intl.NumberFormat(locale).format(count),
      });
    default:
      return interpolate(plural(item.type, count), { name, count: String(count) });
  }
}

function renderEmail(lines: string[], strings: Strings, locale: string): Email {
  const many = new Intl.PluralRules(locale).select(lines.length) === 'one' ? 'one' : 'other';
  const subject = interpolate(strings.email[`subject_${many}`], { first: lines[0] ?? '' });
  const items = lines.map((line) => `<li style="margin:6px 0">${escapeHtml(line)}</li>`).join('');
  return {
    subject,
    text: [
      strings.email.heading,
      '',
      strings.email.intro,
      ...lines.map((line) => `- ${line}`),
      '',
      strings.email.footer,
    ].join('\n'),
    html: `<!doctype html>
<html><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1f1f1f;max-width:480px;margin:0 auto;padding:24px">
<h1 style="font-size:20px">${escapeHtml(strings.email.heading)}</h1>
<p>${escapeHtml(strings.email.intro)}</p>
<ul style="padding-left:20px">${items}</ul>
<p style="color:#6b6b6b;font-size:13px">${escapeHtml(strings.email.footer)}</p>
</body></html>`,
  };
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
  const expected = Deno.env.get('CELEBRATION_SECRET');
  const authorization = request.headers.get('Authorization') ?? '';
  const given = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : '';
  await request.body?.cancel();
  // Without a configured secret nothing is accepted.
  if (!expected || expected.length < 32 || !sameSecret(given, expected)) {
    return reply(401, { error: 'not_authenticated' });
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const now = new Date();
  const keepFrom = new Date(now.getTime() - KEEP_LOG_DAYS * 86_400_000).toISOString().slice(0, 10);
  await admin.from('celebration_emails').delete().lt('local_date', keepFrom);

  const { data, error } = await admin.rpc('celebration_recipients');
  if (error) return reply(500, { error: 'list_failed' });
  const recipients = (data ?? []) as Recipient[];

  const couples = new Map<string, Promise<CoupleData>>();
  let checked = 0;
  let sent = 0;
  let failed = 0;
  for (const recipient of recipients) {
    checked++;
    try {
      const local = localNow(now, recipient.time_zone);
      if (!local || local.hour < SEND_FROM_HOUR) continue;

      const { data: already } = await admin
        .from('celebration_emails')
        .select('user_id')
        .eq('user_id', recipient.user_id)
        .eq('local_date', local.date)
        .maybeSingle();
      if (already) continue;

      let couple = couples.get(recipient.couple_id);
      if (!couple) {
        couple = loadCouple(admin, recipient.couple_id);
        couples.set(recipient.couple_id, couple);
      }
      const locale: Locale = recipient.locale in catalog ? (recipient.locale as Locale) : 'en';
      const celebrations = celebrationsOn(local.date, {
        ...(await couple),
        monthiversary: recipient.celebrate_monthiversary,
        country: recipient.country,
        locale,
      });
      if (celebrations.length === 0) continue;

      // Record first: if another run already took this person and day, nothing is inserted.
      const { data: claimed, error: claimError } = await admin
        .from('celebration_emails')
        .upsert(
          { user_id: recipient.user_id, couple_id: recipient.couple_id, local_date: local.date },
          { onConflict: 'user_id,local_date', ignoreDuplicates: true },
        )
        .select('user_id');
      if (claimError) throw new Error('claim');
      if (!claimed || claimed.length === 0) continue;

      const strings = catalog[locale];
      const lines = celebrations.map((item) => lineOf(item, strings, locale));
      const delivered = await deliver(recipient.email, renderEmail(lines, strings, locale));
      if (delivered) {
        sent++;
      } else {
        failed++;
        await admin
          .from('celebration_emails')
          .delete()
          .eq('user_id', recipient.user_id)
          .eq('local_date', local.date);
      }
    } catch {
      failed++;
    }
  }

  return reply(200, { checked, sent, failed });
});
