// drive-oauth-callback: Google's redirect after a member allows (or denies) Drive access.
// No user JWT: the request is trusted only through the signed, 15-minute state issued by
// drive-connect for that member and couple. Stores the refresh token in Vault, creates (or
// reuses) the "You & Me" folder and marks the connection connected. Each member may have one
// connected Drive; a Google account already connected by the partner is refused without
// revoking anything, since revoking would end the partner's grant too. Replies in plain text,
// because pages on the default functions domain cannot be HTML.
// Never log the code, tokens, state or ids.
import { createClient } from '@supabase/supabase-js';

import callbackText from '../_shared/drive-callback.json' with { type: 'json' };
import { verifyToken } from '../_shared/drive-schemas.ts';
import {
  createFolder,
  exchangeCode,
  folderExists,
  googleAccount,
  memberDrive,
  revokeToken,
} from '../_shared/drive.ts';

type Locale = keyof typeof callbackText;
type Outcome = keyof (typeof callbackText)['en'];

function text(locale: Locale, outcome: Outcome, status = 200): Response {
  return new Response(callbackText[locale][outcome], {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

Deno.serve(async (request) => {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const params = new URL(request.url).searchParams;
  const secret = Deno.env.get('MEDIA_LINK_SECRET');
  const payload =
    secret && secret.length >= 32 ? await verifyToken(params.get('state') ?? '', secret) : null;
  if (!payload || typeof payload.couple !== 'string' || typeof payload.user !== 'string') {
    return text('en', 'failed', 400);
  }
  const coupleId = payload.couple;
  const userId = payload.user;

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: profile } = await admin
    .from('profiles')
    .select('locale')
    .eq('id', userId)
    .maybeSingle();
  const locale: Locale =
    profile?.locale && profile.locale in callbackText ? (profile.locale as Locale) : 'en';

  // Denied or cancelled on Google's page.
  if (params.get('error') || !params.get('code')) return text(locale, 'cancelled');

  // Still a member, and the member did not connect a Drive in the meantime.
  const { data: member } = await admin
    .from('couple_members')
    .select('user_id')
    .eq('couple_id', coupleId)
    .eq('user_id', userId)
    .maybeSingle();
  if (!member) return text(locale, 'failed', 403);

  let refreshToken: string | null = null;
  try {
    if (await memberDrive(admin, coupleId, userId)) return text(locale, 'failed', 409);

    const tokens = await exchangeCode(params.get('code')!);
    if (!tokens) return text(locale, 'failed', 400);
    refreshToken = tokens.refreshToken;
    const account = await googleAccount(tokens.accessToken);

    // Reconnecting the same Google account reuses its connection, so its photos come back.
    const { data: earlier } = await admin
      .from('drive_connections')
      .select('id, folder_id, status, connected_by')
      .eq('couple_id', coupleId)
      .eq('google_account', account)
      .maybeSingle();
    // The partner's connected account: keep theirs. The new token is dropped unstored; revoking
    // it would revoke the whole grant of that Google account, ending the partner's access.
    if (earlier && earlier.status === 'connected' && earlier.connected_by !== userId) {
      refreshToken = null;
      return text(locale, 'accountInUse', 409);
    }
    const folderId =
      earlier && (await folderExists(tokens.accessToken, earlier.folder_id as string))
        ? (earlier.folder_id as string)
        : await createFolder(tokens.accessToken);

    let connectionId: string;
    if (earlier) {
      const { error } = await admin
        .from('drive_connections')
        .update({
          status: 'connected',
          connected_by: userId,
          folder_id: folderId,
          connected_at: new Date().toISOString(),
          disconnected_at: null,
        })
        .eq('id', earlier.id);
      if (error) throw new Error('update_failed');
      connectionId = earlier.id as string;
    } else {
      const { data: created, error } = await admin
        .from('drive_connections')
        .insert({
          couple_id: coupleId,
          connected_by: userId,
          google_account: account,
          folder_id: folderId,
          status: 'connected',
        })
        .select('id')
        .single();
      if (error || !created) throw new Error('insert_failed');
      connectionId = created.id as string;
    }

    const { error: storeError } = await admin.rpc('drive_store_token', {
      connection_id: connectionId,
      token: tokens.refreshToken,
    });
    if (storeError) {
      await admin.rpc('drive_disconnect', { connection_id: connectionId });
      throw new Error('store_failed');
    }
    return text(locale, 'connected');
  } catch {
    if (refreshToken) await revokeToken(refreshToken);
    return text(locale, 'failed', 500);
  }
});
