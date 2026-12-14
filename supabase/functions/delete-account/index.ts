// delete-account: permanently deletes the caller's own account. The caller leaves their
// couple with the usual rules; spaces left without members (and any older one of theirs still
// restorable) are purged at once with their files; then the profile photos and the account.
// The account is always the caller's, from the JWT: the body names nothing.
// Never log ids, names, tokens, file names or URLs.
import {
  deleteAccountRequestSchema,
  type DeleteAccountResponse,
} from '../_shared/account-schemas.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';
import { removeFolder } from '../_shared/storage.ts';

const MEDIA_BUCKET = 'media';
const AVATARS_BUCKET = 'avatars';

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { user, admin } = who;

  const parsed = deleteAccountRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return reply(400, { error: 'invalid_input' });

  try {
    const { data: spaces, error: prepareError } = await admin.rpc('prepare_account_deletion', {
      user_id: user.id,
    });
    if (prepareError) throw new Error('prepare_failed');

    // Files first, rows after: a failure stops before anything points to missing files, and
    // the account stays so the person can try again.
    for (const coupleId of (spaces ?? []) as string[]) {
      await removeFolder(admin, MEDIA_BUCKET, coupleId);
      const { error: purgeError } = await admin.rpc('purge_couple', {
        couple_id: coupleId,
        immediate: true,
      });
      if (purgeError) throw new Error('purge_failed');
    }

    await removeFolder(admin, AVATARS_BUCKET, user.id);

    // Cascades the profile, membership and invite attempts; authorship becomes null.
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw new Error('delete_failed');
  } catch {
    return reply(500, { error: 'delete_failed' });
  }

  const body: DeleteAccountResponse = { deleted: true };
  return reply(200, { ...body });
});
