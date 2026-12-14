import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { AVATAR_BUCKET, AVATAR_MAX_BYTES, AVATAR_SIZE, avatarPath } from 'shared';

import { envResult } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { launchPicker, readFileBlob, type PhotoSource } from '@/media';

const JPEG = 'image/jpeg';

/** A profile photo action failed; the screen shows `profile.errors.photoFailed`. */
export class ProfilePhotoError extends Error {}

/**
 * One image from the gallery or the camera, cropped to a square by the system on a phone
 * (web has no crop: the centre square is taken in `prepareProfilePhoto`). Null if cancelled.
 */
export async function pickProfilePhoto(source: PhotoSource): Promise<string | null> {
  const result = await launchPicker(source, {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (result.canceled) return null;
  return result.assets[0]?.uri ?? null;
}

/** The centre square at 512 × 512, re-encoded as JPEG 0.85, which drops EXIF and location. */
export async function prepareProfilePhoto(uri: string): Promise<Blob> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(original.width, original.height);
  const image = await ImageManipulator.manipulate(original)
    .crop({
      originX: Math.floor((original.width - side) / 2),
      originY: Math.floor((original.height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE })
    .renderAsync();
  const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  const blob = await readFileBlob(saved.uri);
  if (blob.size > AVATAR_MAX_BYTES) throw new ProfilePhotoError('photo_too_large');
  return blob;
}

/** A random v4 uuid for the file name; names only need to be unique, not secret. */
function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16);
  const s = hex.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

/**
 * Uploads with React Native's XHR, which sends a file Blob on every platform (`expo/fetch`
 * cannot), as the signed-in person: the bucket policies allow only their own folder.
 */
async function upload(path: string, file: Blob): Promise<void> {
  if (!supabase || !envResult.success) throw new ProfilePhotoError('not_configured');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ProfilePhotoError('signed_out');
  const { EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: anonKey } = envResult.data;
  const target = `${url}/storage/v1/object/${AVATAR_BUCKET}/${path}`;
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', target);
    request.setRequestHeader('apikey', anonKey);
    request.setRequestHeader('authorization', `Bearer ${token}`);
    request.setRequestHeader('content-type', JPEG);
    request.setRequestHeader('x-upsert', 'false');
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new ProfilePhotoError('upload_failed'));
    request.onerror = () => reject(new ProfilePhotoError('upload_failed'));
    request.send(file);
  });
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
 * Upload → point the profile at it → delete the previous file. If the upload or the update
 * fails, the new file is deleted when possible and the previous photo stays.
 */
export async function setProfilePhoto(
  userId: string,
  previousPath: string | null,
  file: Blob,
): Promise<void> {
  if (!supabase) throw new ProfilePhotoError('not_configured');
  const path = avatarPath(userId, newId());
  await upload(path, file);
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

/** A one-hour link to a stored profile photo, or null when it cannot be made. */
export async function avatarUrl(path: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}
