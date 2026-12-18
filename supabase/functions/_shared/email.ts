// E-mail helpers for functions that send app e-mails. Never log addresses or content.

export type Email = { subject: string; html: string; text: string };

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

/**
 * Delivers through Mailpit locally (`MAILPIT_URL`) or the Resend API in the cloud. The
 * sender is `INVITE_FROM`, shared by every app e-mail.
 */
export async function deliver(to: string, email: Email): Promise<boolean> {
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

/** Constant-time comparison, so a secret cannot be guessed byte by byte. */
export function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
