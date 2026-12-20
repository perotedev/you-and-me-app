import exifr from 'exifr';
import {
  exifLocation,
  exifTakenAt,
  MAX_FILE_BYTES,
  PHOTO_MAX_SIDE,
  THUMB_MAX_SIDE,
  type PhotoLocation,
  type UploadFileInfo,
} from 'shared';

/**
 * A photo the person picked, before any processing. Only the date and the place it was
 * taken are kept; the place stays in memory (it groups photos and is never sent).
 */
export interface PickedPhoto {
  key: string;
  file: File;
  takenAt: string | null;
  location: PhotoLocation | null;
}

/** A photo ready to upload: re-encoded JPEG files (no EXIF, no GPS) and what the server needs. */
export interface PreparedPhoto {
  photo: Blob;
  thumb: Blob;
  info: UploadFileInfo;
}

/** The raw EXIF tags read from a file (`reviveValues: false`: dates stay EXIF strings). */
export interface RawTags {
  DateTimeOriginal?: unknown;
  CreateDate?: unknown;
  DateTime?: unknown;
  GPSLatitude?: unknown;
  GPSLatitudeRef?: unknown;
  GPSLongitude?: unknown;
  GPSLongitudeRef?: unknown;
}

const TAGS = [
  'DateTimeOriginal',
  'CreateDate',
  'DateTime',
  'GPSLatitude',
  'GPSLatitudeRef',
  'GPSLongitude',
  'GPSLongitudeRef',
];

/** The date taken and the place, with the same rules as the app (`shared` EXIF helpers). */
export function metadataFromTags(tags: RawTags | null | undefined): {
  takenAt: string | null;
  location: PhotoLocation | null;
} {
  if (!tags) return { takenAt: null, location: null };
  const exif = tags as Record<string, unknown>;
  return {
    takenAt: exifTakenAt({
      DateTimeOriginal: tags.DateTimeOriginal ?? tags.CreateDate,
      DateTime: tags.DateTime,
    }),
    location: exifLocation(exif),
  };
}

let pickCounter = 0;

/** Reads only the date and place of each file; a file without readable EXIF has neither. */
export async function readPicked(files: readonly File[]): Promise<PickedPhoto[]> {
  return Promise.all(
    files.map(async (file) => {
      const tags = (await exifr
        .parse(file, { pick: TAGS, reviveValues: false, translateValues: false })
        .catch(() => null)) as RawTags | null;
      return { key: `${Date.now()}-${pickCounter++}`, file, ...metadataFromTags(tags) };
    }),
  );
}

type Source = ImageBitmap | HTMLImageElement;

/** Decodes the file upright; an `<img>` is the fallback where `createImageBitmap` fails. */
async function decode(file: Blob): Promise<{ image: Source; release: () => void }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { image: bitmap, release: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { image, release: () => URL.revokeObjectURL(url) };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
}

const sizeOf = (image: Source) =>
  image instanceof HTMLImageElement
    ? { width: image.naturalWidth, height: image.naturalHeight }
    : { width: image.width, height: image.height };

/** The size with the long side at most `maxSide`, never upscaled. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const longSide = Math.max(width, height);
  if (longSide <= maxSide) return { width, height };
  const scale = maxSide / longSide;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Draws `image` (or its `crop` square) at `width` × `height` and encodes JPEG; no EXIF. */
export async function encodeJpeg(
  image: Source,
  width: number,
  height: number,
  quality: number,
  crop?: { x: number; y: number; side: number },
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no_canvas');
  context.imageSmoothingQuality = 'high';
  if (crop) context.drawImage(image, crop.x, crop.y, crop.side, crop.side, 0, 0, width, height);
  else context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality),
  );
  // Frees the pixels at once (phones keep canvas memory until collected).
  canvas.width = 0;
  canvas.height = 0;
  if (!blob) throw new Error('encode_failed');
  return blob;
}

/** Decodes `file` and hands it to `work`, then frees it. */
export async function withDecoded<T>(
  file: Blob,
  work: (image: Source, size: { width: number; height: number }) => Promise<T>,
): Promise<T> {
  const { image, release } = await decode(file);
  try {
    return await work(image, sizeOf(image));
  } finally {
    release();
  }
}

/** Compresses a picked photo (2048 px, JPEG 0.8) and makes its thumbnail (400 px, JPEG 0.7). */
export async function preparePhoto(picked: PickedPhoto): Promise<PreparedPhoto> {
  const { photo, size } = await withDecoded(picked.file, async (image, original) => {
    const size = fitWithin(original.width, original.height, PHOTO_MAX_SIDE);
    return { photo: await encodeJpeg(image, size.width, size.height, 0.8), size };
  });
  // The thumbnail comes from the compressed photo, as in the app: a smaller decode.
  const thumb = await withDecoded(photo, (image) => {
    const thumbSize = fitWithin(size.width, size.height, THUMB_MAX_SIDE);
    return encodeJpeg(image, thumbSize.width, thumbSize.height, 0.7);
  });
  if (photo.size > MAX_FILE_BYTES || thumb.size > MAX_FILE_BYTES) {
    throw new Error('photo_too_large');
  }
  return {
    photo,
    thumb,
    info: {
      byteSize: photo.size,
      thumbByteSize: thumb.size,
      width: size.width,
      height: size.height,
      takenAt: picked.takenAt,
    },
  };
}
