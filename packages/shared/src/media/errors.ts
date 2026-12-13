/** Translation keys for photo errors (`media.errors` catalog group). */
export type MediaErrorKey =
  | 'media.errors.quotaExceeded'
  | 'media.errors.tooManyFiles'
  | 'media.errors.notMember'
  | 'media.errors.uploadFailed'
  | 'media.errors.generic';

const KEY_BY_CODE: Readonly<Record<string, MediaErrorKey>> = {
  quota_exceeded: 'media.errors.quotaExceeded',
  too_many_files: 'media.errors.tooManyFiles',
  not_member: 'media.errors.notMember',
  upload_mismatch: 'media.errors.uploadFailed',
};

/** Maps a media function error code to a translation key; server messages are never shown. */
export function mediaErrorKey(code: string | null | undefined): MediaErrorKey {
  return code && Object.hasOwn(KEY_BY_CODE, code)
    ? (KEY_BY_CODE[code] as MediaErrorKey)
    : 'media.errors.generic';
}
