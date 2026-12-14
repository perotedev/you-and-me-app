// Shared by the functions that delete data: removes every file directly inside a folder of a
// bucket, page by page, with the service role. Never log file names or URLs.
import type { SupabaseClient } from '@supabase/supabase-js';

const PAGE = 100;

/**
 * Removes the files of `bucket/folder/` and returns how many were removed. Throws when a
 * listing or a removal fails, so the caller can stop before deleting the rows that point to
 * them; files already removed stay removed, so trying again is safe.
 */
export async function removeFolder(
  admin: SupabaseClient,
  bucket: string,
  folder: string,
): Promise<number> {
  let removed = 0;
  for (;;) {
    const { data: page, error: listError } = await admin.storage
      .from(bucket)
      .list(folder, { limit: PAGE });
    if (listError) throw new Error('list_failed');
    if (!page || page.length === 0) return removed;
    const { error: removeError } = await admin.storage
      .from(bucket)
      .remove(page.map((file) => `${folder}/${file.name}`));
    if (removeError) throw new Error('remove_failed');
    removed += page.length;
  }
}
