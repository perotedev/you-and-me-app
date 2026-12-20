import type {
  MediaCompleteResponse,
  PhotoTarget,
  PhotoUpload,
  SignedUpload,
  UploadFileInfo,
} from 'shared';

/** Permission to upload one photo and its thumbnail. */
export interface UploadSession {
  mediaId: string;
  photo: PhotoUpload;
  thumb: SignedUpload;
}

/** A failure from the media functions: a code the web app maps to a translation key. */
export class StorageError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/**
 * Sends a couple's photos. Session based: each photo goes to Supabase Storage or to the
 * couple's connected Google Drive, as the server decides. Viewing lives in `data/`.
 */
export interface UploadProvider {
  /** Reserves quota and returns one session per file, in order. Throws StorageError. */
  createUploadSessions(target: PhotoTarget, files: UploadFileInfo[]): Promise<UploadSession[]>;
  /** Sends both files of one photo; `onProgress` gets 0..1. Throws on failure. */
  upload(
    session: UploadSession,
    files: { photo: Blob; thumb: Blob },
    onProgress: (ratio: number) => void,
  ): Promise<void>;
  /** Checks the uploaded files and marks the photos ready. */
  complete(mediaIds: string[]): Promise<MediaCompleteResponse>;
  /** Deletes the photos (files, then rows) on the server. Throws StorageError on failure. */
  remove(mediaIds: string[]): Promise<void>;
}
