// Imports nothing but zod: the Drive Edge Functions (Deno) run a copy of this file from
// supabase/functions/_shared. After editing, run `pnpm functions:shared`.
import { z } from 'zod';

/**
 * Body of drive-connect: start a Google authorization, disconnect the couple's Drive, or
 * read the connected Drive's space.
 */
export const driveConnectRequestSchema = z
  .object({ action: z.enum(['start', 'disconnect', 'quota']) })
  .strict();
export type DriveConnectRequest = z.infer<typeof driveConnectRequestSchema>;

const bytes = z.number().int().nonnegative();

/**
 * Answer of drive-connect `quota`: one entry per connected Drive of the couple, naming the
 * member who connected it, with the Google account's storage in bytes (`limit` null when the
 * account has no limit), or `failed` when it could not be read. Nothing else about the
 * account. An empty list means no Drive is connected.
 */
export const driveSpaceSchema = z.union([
  z.object({ connectedBy: z.guid(), limit: bytes.nullable(), usage: bytes }).strict(),
  z.object({ connectedBy: z.guid(), failed: z.literal(true) }).strict(),
]);
export type DriveSpaceEntry = z.infer<typeof driveSpaceSchema>;

export const driveQuotaResponseSchema = z
  .object({ drives: z.array(driveSpaceSchema).max(2) })
  .strict();
export type DriveQuotaResponse = z.infer<typeof driveQuotaResponseSchema>;

/** Body of media-view-links and media-remove: the photos, by id. */
export const mediaIdsRequestSchema = z
  .object({ mediaIds: z.array(z.uuid()).min(1).max(100) })
  .strict();
export type MediaIdsRequest = z.infer<typeof mediaIdsRequestSchema>;

/** One answer of media-view-links: a link, or `unavailable` when the Drive is disconnected. */
export type MediaViewLink =
  { mediaId: string; url: string } | { mediaId: string; unavailable: true };

/** How long a Google authorization may take before its state is refused. */
export const DRIVE_STATE_TTL_SECONDS = 15 * 60;
/** How long a link to a Drive photo works. */
export const MEDIA_LINK_TTL_SECONDS = 60 * 60;

// Signed tokens ------------------------------------------------------------------------------
// HMAC-SHA256 with a server secret, through Web Crypto (Deno and Node have it). Used for the
// OAuth `state` and for links to Drive photos; never for anything a client may choose freely.

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmac(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
}

/** Constant-time comparison of two signatures. */
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/** `<payload>.<signature>`, both base64url; `exp` is seconds since the epoch. */
export async function signToken(
  payload: { exp: number } & Record<string, unknown>,
  secret: string,
): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  return `${body}.${toBase64Url(await hmac(secret, body))}`;
}

/** The payload when the signature matches and `exp` is still ahead of `now` (seconds). */
export async function verifyToken(
  token: string,
  secret: string,
  now: number = Math.floor(Date.now() / 1000),
): Promise<Record<string, unknown> | null> {
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const given = fromBase64Url(signature);
  if (!given || !sameBytes(given, await hmac(secret, body))) return null;
  const bytes = fromBase64Url(body);
  if (!bytes) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    if (typeof payload !== 'object' || payload === null) return null;
    const exp = (payload as { exp?: unknown }).exp;
    if (typeof exp !== 'number' || exp <= now) return null;
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Signature of a Drive photo link (`m` = media id, `e` = expiry in seconds). */
export async function signMediaLink(mediaId: string, exp: number, secret: string): Promise<string> {
  return toBase64Url(await hmac(secret, `media:${mediaId}:${exp}`));
}

/** True when the link is signed for this media and has not expired. */
export async function verifyMediaLink(
  mediaId: string,
  exp: number,
  signature: string,
  secret: string,
  now: number = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!Number.isInteger(exp) || exp <= now) return false;
  const given = fromBase64Url(signature);
  return given !== null && sameBytes(given, await hmac(secret, `media:${mediaId}:${exp}`));
}
