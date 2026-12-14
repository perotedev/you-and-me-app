/** Side of the square profile photo, in pixels. */
export const AVATAR_SIZE = 512;

/** Largest profile photo the `avatars` bucket accepts (its file_size_limit). */
export const AVATAR_MAX_BYTES = 1_048_576;

/** The private Storage bucket of profile photos. */
export const AVATAR_BUCKET = 'avatars';

/** Where a profile photo is stored: the owner's folder and a new name per upload. */
export function avatarPath(userId: string, id: string): string {
  return `${userId}/${id}.jpg`;
}
