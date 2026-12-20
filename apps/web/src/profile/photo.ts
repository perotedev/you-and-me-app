import { AVATAR_BUCKET, AVATAR_MAX_BYTES, AVATAR_SIZE, avatarPath } from 'shared';

import { supabase } from '@/lib/supabase';
import { encodeJpeg, withDecoded } from '@/media/preparePhoto';

import type { CropFractions } from './crop';

const JPEG = 'image/jpeg';

/** A profile photo action failed; the screen shows `profile.errors.photoFailed`. */
export class ProfilePhotoError extends Error {}

/**
 * The framed square (the centre square when none is given) at 512 × 512, re-encoded as
 * JPEG 0.85, which drops EXIF and location.
 */
export async function prepareProfilePhoto(file: Blob, crop?: CropFractions): Promise<Blob> {
  const blob = await withDecoded(file, (image, size) => {
    const short = Math.min(size.width, size.height);
    const side = Math.max(1, Math.floor((crop?.side ?? 1) * short));
    const x = crop ? crop.x * size.width : (size.width - side) / 2;
    const y = crop ? crop.y * size.height : (size.height - side) / 2;
    return encodeJpeg(image, AVATAR_SIZE, AVATAR_SIZE, 0.85, {
      x: Math.min(Math.max(0, Math.floor(x)), size.width - side),
      y: Math.min(Math.max(0, Math.floor(y)), size.height - side),
      side,
    });
  });
  if (blob.size > AVATAR_MAX_BYTES) throw new ProfilePhotoError('photo_too_large');
  return blob;
}

/** Deletes files from the person's folder; failures leave an orphan only they can reach. */
async function removeFiles(paths: string[]): Promise<void> {
  if (!supabase || paths.length === 0) return;
  await supabase.storage
    .from(AVATAR_BUCKET)
    .remove(paths)
    .catch(() => undefined);
}

/**
 * Upload (as the signed-in person: the bucket policies allow only their own folder) → point
 * the profile at it → delete the previous file. If the upload or the update fails, the new
 * file is deleted when possible and the previous photo stays.
 */
export async function setProfilePhoto(
  userId: string,
  previousPath: string | null,
  file: Blob,
): Promise<void> {
  if (!supabase) throw new ProfilePhotoError('not_configured');
  const path = avatarPath(userId, crypto.randomUUID());
  const uploaded = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { contentType: JPEG, upsert: false });
  if (uploaded.error) throw new ProfilePhotoError('upload_failed');
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
  if (error) {
    await removeFiles([path]);
    throw new ProfilePhotoError('update_failed');
  }
  if (previousPath) await removeFiles([previousPath]);
}

/** Clears the stored photo and the Google picture, then deletes the file. */
export async function removeProfilePhoto(userId: string, path: string | null): Promise<void> {
  if (!supabase) throw new ProfilePhotoError('not_configured');
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_path: null, avatar_url: null })
    .eq('id', userId);
  if (error) throw new ProfilePhotoError('update_failed');
  if (path) await removeFiles([path]);
}
