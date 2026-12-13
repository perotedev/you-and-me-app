// send-invite: creates an invite for the caller's couple and e-mails it to the partner.
// Never log the code, the link or the e-mail address.
import { createClient } from '@supabase/supabase-js';

import { sendInviteSchema, type SendInviteInput } from '../_shared/couple-schemas.ts';
import inviteEmail from '../_shared/invite-email.json' with { type: 'json' };

type Strings = (typeof inviteEmail)['en'];
type Email = { subject: string; html: string; text: string };

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Error codes raised by `create_invite` and the HTTP status each one gets. */
const STATUS_BY_CODE: Readonly<Record<string, number>> = {
  not_authenticated: 401,
  not_member: 403,
  partner_already: 409,
  invite_limit: 429,
};

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/** True when `linkBase` starts with one of the comma-separated `INVITE_LINK_ORIGINS`. */
function isAllowedLinkBase(linkBase: string): boolean {
  const origins = (Deno.env.get('INVITE_LINK_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.some((origin) => {
    const prefix = origin.endsWith('/') ? origin : `${origin}/`;
    return linkBase.startsWith(prefix);
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

function formatExpiry(expiresAt: string, locale: string, timeZone: string | undefined): string {
  const date = new Date(expiresAt);
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'long',
      timeZone: timeZone ?? 'UTC',
    }).format(date);
  } catch {
    // Unknown time zone from the app: fall back to UTC rather than failing the invite.
    return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
  }
}

function renderEmail(
  strings: Strings,
  values: { inviter: string; couple: string; code: string; link: string; date: string },
): Email {
  const text = (key: keyof Strings) => interpolate(strings[key], values);
  const html = (key: keyof Strings) =>
    escapeHtml(strings[key]).replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
      name in values ? escapeHtml(values[name as keyof typeof values]) : match,
    );
  const code = escapeHtml(values.code);
  const link = escapeHtml(values.link);

  return {
    subject: text('subject'),
    text: [
      text('heading'),
      '',
      text('intro'),
      '',
      `${text('codeLabel')}: ${values.code}`,
      text('steps'),
      '',
      text('linkIntro'),
      values.link,
      '',
      text('expires'),
      '',
      text('ignore'),
    ].join('\n'),
    html: `<!doctype html>
<html><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1f1f1f;max-width:480px;margin:0 auto;padding:24px">
<h1 style="font-size:20px">${html('heading')}</h1>
<p>${html('intro')}</p>
<p style="margin-bottom:4px">${html('codeLabel')}</p>
<p style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:0">${code}</p>
<p>${html('steps')}</p>
<p>${html('linkIntro')}<br><a href="${link}">${link}</a></p>
<p>${html('expires')}</p>
<p style="color:#6b6b6b;font-size:13px">${html('ignore')}</p>
</body></html>`,
  };
}

/** Delivers through Mailpit locally (`MAILPIT_URL`) or the Resend API in the cloud. */
async function deliver(to: string, email: Email): Promise<boolean> {
  const from = Deno.env.get('INVITE_FROM') ?? 'You & Me <noreply@example.com>';
  const mailpit = Deno.env.get('MAILPIT_URL');
  if (mailpit) {
    const match = /^(.*)<(.+)>$/.exec(from);
    const response = await fetch(`${mailpit}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: match ? { Name: match[1].trim(), Email: match[2] } : { Email: from },
        To: [{ Email: to }],
        Subject: email.subject,
        Text: email.text,
        HTML: email.html,
      }),
    });
    return response.ok;
  }

  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return false;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  });
  return response.ok;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return reply(401, { error: 'not_authenticated' });

  // A client acting as the caller, so RLS and the function checks in create_invite apply.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(
    authorization.slice('Bearer '.length),
  );
  if (userError || !userData.user) return reply(401, { error: 'not_authenticated' });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: 'invalid_request' });
  }
  const parsed = sendInviteSchema.safeParse(body);
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.some((issue) => issue.path[0] === 'email');
    return reply(400, { error: emailIssue ? 'invalid_email' : 'invalid_request' });
  }
  const input: SendInviteInput = parsed.data;
  if (!isAllowedLinkBase(input.linkBase)) return reply(400, { error: 'invalid_link' });

  // Read through RLS: only members see the couple, so outsiders stop here with no invite made.
  const [{ data: couple }, { data: profile }] = await Promise.all([
    supabase.from('couples').select('name').eq('id', input.coupleId).maybeSingle(),
    supabase.from('profiles').select('display_name').eq('id', userData.user.id).maybeSingle(),
  ]);
  if (!couple) return reply(403, { error: 'not_member' });

  const { data: rows, error: inviteError } = await supabase.rpc('create_invite', {
    couple_id: input.coupleId,
    email: input.email,
  });
  if (inviteError) {
    const status = STATUS_BY_CODE[inviteError.message];
    if (status) return reply(status, { error: inviteError.message });
    console.error('send-invite: create_invite failed', inviteError.code);
    return reply(500, { error: 'generic' });
  }
  const invite = (rows as { code: string; invite_id: string; expires_at: string }[])[0];
  const result = { code: invite.code, inviteId: invite.invite_id, expiresAt: invite.expires_at };

  const email = renderEmail(inviteEmail[input.locale], {
    inviter: profile?.display_name ?? '',
    couple: couple.name as string,
    code: `${invite.code.slice(0, 4)}-${invite.code.slice(4)}`,
    link: `${input.linkBase}${invite.code}`,
    date: formatExpiry(invite.expires_at, input.locale, input.timeZone),
  });

  // Local only: return the rendered e-mail to the caller instead of sending it.
  if (Deno.env.get('INVITE_DRY_RUN') === '1') return reply(200, { ...result, email });

  try {
    if (await deliver(input.email, email)) return reply(200, result);
  } catch {
    // Fall through: report the failure without details that could contain the address.
  }
  console.error('send-invite: delivery failed');
  // The invite exists, so return its code for the app to show and share instead.
  return reply(502, { error: 'email_failed', ...result });
});
