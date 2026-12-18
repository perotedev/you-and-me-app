import { z } from 'zod';

/**
 * Photo upload limits and the request bodies of the media-upload and media-complete Edge
 * Functions. This file imports only zod: `pnpm functions:shared` copies it into
 * supabase/functions/_shared so the app and the functions check the same rules.
 */

/**
 * Space each couple may use in Supabase Storage, photos and thumbnails together. Changing
 * this number is all it takes to change the quota.
 */
export const SUPABASE_STORAGE_QUOTA_BYTES = 50 * 1024 * 1024;

/** Most photos per upload request (also the picker's limit on moment and milestone screens). */
export const MAX_PHOTOS_PER_UPLOAD = 20;
/** Most photos picked at once in the quick add; uploads go in requests of `MAX_PHOTOS_PER_UPLOAD`. */
export const QUICK_ADD_MAX_PHOTOS = 100;
/** Long side of a stored photo, in pixels. */
export const PHOTO_MAX_SIDE = 2048;
/** Long side of a thumbnail, in pixels. */
export const THUMB_MAX_SIDE = 400;
/** Largest stored file (the `media` bucket's file size limit). */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const fileBytes = z.number().int().min(1).max(MAX_FILE_BYTES);
const side = z.number().int().min(1).max(PHOTO_MAX_SIDE);

export const uploadFileInfoSchema = z.object({
  byteSize: fileBytes,
  thumbByteSize: fileBytes,
  width: side,
  height: side,
  /** When the photo was taken (EXIF), as an ISO timestamp; null when unknown. */
  takenAt: z.iso.datetime({ offset: true }).nullable(),
});

const uploadFiles = z.array(uploadFileInfoSchema).min(1).max(MAX_PHOTOS_PER_UPLOAD);

/** Photos go to exactly one moment or one milestone. */
export const mediaUploadRequestSchema = z.union([
  z.strictObject({ momentId: z.uuid(), files: uploadFiles }),
  z.strictObject({ milestoneId: z.uuid(), files: uploadFiles }),
]);

export const mediaCompleteRequestSchema = z.object({
  mediaIds: z.array(z.uuid()).min(1).max(MAX_PHOTOS_PER_UPLOAD),
});

/** Every JPEG file starts with these bytes (SOI marker followed by the next marker's 0xFF). */
export const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;

/** True when `head` (the first bytes of a file) starts like a JPEG. */
export function hasJpegSignature(head: Uint8Array): boolean {
  return JPEG_SIGNATURE.every((byte, index) => head[index] === byte);
}

export type UploadFileInfo = z.infer<typeof uploadFileInfoSchema>;
export type MediaUploadRequest = z.infer<typeof mediaUploadRequestSchema>;
/** Where uploaded photos go: a moment or a milestone. */
export type PhotoTarget = { momentId: string } | { milestoneId: string };
export type MediaCompleteRequest = z.infer<typeof mediaCompleteRequestSchema>;

/** A signed upload permission for one Storage object (`uploadToSignedUrl(path, token, …)`). */
export interface SignedUpload {
  path: string;
  token: string;
}

/**
 * Where the full photo goes: a signed Supabase upload, or a Google Drive resumable session URL
 * (a one-use upload credential, never logged) that takes one PUT of the JPEG.
 */
export type PhotoUpload = ({ kind: 'supabase' } & SignedUpload) | { kind: 'gdrive'; url: string };

/** media-upload's answer: one entry per requested file, in the same order. */
export interface MediaUploadResponse {
  uploads: { mediaId: string; photo: PhotoUpload; thumb: SignedUpload }[];
}

/** media-complete's answer. */
export interface MediaCompleteResponse {
  ready: string[];
  failed: string[];
}

/** Error codes the media functions answer with (`{ error: code }`). */
export const MEDIA_ERROR_CODES = [
  'not_authenticated',
  'not_member',
  'invalid_input',
  'too_many_files',
  'quota_exceeded',
] as const;
export type MediaErrorCode = (typeof MEDIA_ERROR_CODES)[number];
