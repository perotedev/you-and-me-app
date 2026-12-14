// drive-connect: starts connecting the caller's Google Drive as their couple's storage, or
// disconnects it. `start` returns Google's authorization URL with a signed, short-lived state;
// the tokens are received by drive-oauth-callback and never reach a device.
// Only the member who connected the Drive may disconnect it. Never log tokens or URLs.
import {
  DRIVE_STATE_TTL_SECONDS,
  driveConnectRequestSchema,
  signToken,
} from '../_shared/drive-schemas.ts';
import {
  AUTH_URL,
  callbackUrl,
  connectedDrive,
  disconnect,
  DRIVE_SCOPE,
  googleClient,
} from '../_shared/drive.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { user, admin } = who;

  const parsed = driveConnectRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return reply(400, { error: 'invalid_input' });

  const { data: membership } = await admin
    .from('couple_members')
    .select('couple_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!membership) return reply(403, { error: 'not_member' });
  const coupleId = membership.couple_id as string;

  try {
    const drive = await connectedDrive(admin, coupleId);

    if (parsed.data.action === 'disconnect') {
      if (!drive) return reply(409, { error: 'not_connected' });
      if (drive.connected_by !== user.id) return reply(403, { error: 'not_connector' });
      await disconnect(admin, drive.id);
      return reply(200, { disconnected: true });
    }

    if (drive) return reply(409, { error: 'already_connected' });
    const secret = Deno.env.get('MEDIA_LINK_SECRET');
    if (!secret || secret.length < 32) return reply(500, { error: 'not_configured' });
    const state = await signToken(
      {
        exp: Math.floor(Date.now() / 1000) + DRIVE_STATE_TTL_SECONDS,
        couple: coupleId,
        user: user.id,
        nonce: crypto.randomUUID(),
      },
      secret,
    );
    const url = new URL(AUTH_URL);
    url.search = new URLSearchParams({
      client_id: googleClient().id,
      redirect_uri: callbackUrl(),
      response_type: 'code',
      scope: DRIVE_SCOPE,
      access_type: 'offline',
      // Always returns a refresh token, also when the account allowed the app before.
      prompt: 'consent',
      include_granted_scopes: 'false',
      state,
    }).toString();
    return reply(200, { url: url.toString() });
  } catch {
    return reply(500, { error: 'drive_failed' });
  }
});
