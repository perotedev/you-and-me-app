import type { MediaCompleteResponse, SignedUpload, UploadFileInfo } from 'shared';

/** A stored photo as the screens use it (a ready `media` row). */
export interface MediaItem {
  id: string;
  momentId: string;
  storageKey: string;
  thumbKey: string;
  width: number;
  height: number;
  takenAt: string | null;
  uploadedBy: string | null;
  createdAt: string;
}

/** Permission to upload one photo and its thumbnail. */
export interface UploadSession {
  mediaId: string;
  photo: SignedUpload;
  thumb: SignedUpload;
}

/** A failure from the provider: a media error code the app maps to a translation key. */
export class StorageError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/**
 * Where a couple's photos live. Couple-level and session based, so Google Drive (a later
 * change) can implement it with resumable sessions without changing screens or tables.
 */
export interface StorageProvider {
  /** Reserves quota and returns one session per file, in order. Throws StorageError. */
  createUploadSessions(momentId: string, files: UploadFileInfo[]): Promise<UploadSession[]>;
  /** Sends both files of one photo; `onProgress` gets 0..1. Throws on failure. */
  upload(
    session: UploadSession,
    files: { photo: Blob; thumb: Blob },
    onProgress: (ratio: number) => void,
  ): Promise<void>;
  /** Checks the uploaded files and marks the photos ready. */
  complete(mediaIds: string[]): Promise<MediaCompleteResponse>;
  /** Short-lived links (1 h) to show photos; never stored or logged. */
  viewUrls(items: MediaItem[], variant: 'thumb' | 'full'): Promise<Map<string, string>>;
  /** Deletes the files, then the rows. Throws StorageError when files cannot be removed. */
  remove(items: MediaItem[]): Promise<void>;
}
