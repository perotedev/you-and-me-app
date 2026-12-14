import type {
  MediaCompleteResponse,
  PhotoTarget,
  PhotoUpload,
  SignedUpload,
  UploadFileInfo,
} from 'shared';

/** A stored photo as the screens use it (a ready `media` row). */
export interface MediaItem {
  id: string;
  /** The moment the photo belongs to, or null when it belongs to a milestone. */
  momentId: string | null;
  /** The milestone the photo belongs to, or null when it belongs to a moment. */
  milestoneId: string | null;
  storageKey: string;
  thumbKey: string;
  /** Where the full-size photo is kept; thumbnails are always in Supabase Storage. */
  provider: 'supabase' | 'gdrive';
  /** False for a Drive photo whose Drive is no longer connected: only its thumbnail shows. */
  available: boolean;
  width: number;
  height: number;
  takenAt: string | null;
  uploadedBy: string | null;
  createdAt: string;
}

/** Permission to upload one photo and its thumbnail. */
export interface UploadSession {
  mediaId: string;
  photo: PhotoUpload;
  thumb: SignedUpload;
}

/** A failure from the provider: a media error code the app maps to a translation key. */
export class StorageError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/**
 * Where a couple's photos live. Couple-level and session based: each photo goes to Supabase
 * Storage or to the couple's connected Google Drive, as the server decides.
 */
export interface StorageProvider {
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
  /** Short-lived links (1 h) to show photos; never stored or logged. */
  viewUrls(items: MediaItem[], variant: 'thumb' | 'full'): Promise<Map<string, string>>;
  /** Deletes the photos (files, then rows) on the server. Throws StorageError on failure. */
  remove(items: MediaItem[]): Promise<void>;
}
