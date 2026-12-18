import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import {
  exifLocation,
  exifTakenAt,
  MAX_FILE_BYTES,
  PHOTO_MAX_SIDE,
  THUMB_MAX_SIDE,
  type PhotoLocation,
  type UploadFileInfo,
} from 'shared';

import { launchPicker, type PhotoSource } from './photoSource';

/**
 * A photo the person picked, before any processing. Only the EXIF date and the place it was
 * taken are kept; the place stays on the device (it is used to group photos, never sent).
 */
export interface PickedPhoto {
  key: string;
  uri: string;
  takenAt: string | null;
  location: PhotoLocation | null;
}

/** A photo ready to upload: re-encoded JPEG files (no EXIF, no GPS) and what the server needs. */
export interface PreparedPhoto {
  photo: Blob;
  thumb: Blob;
  previewUri: string;
  info: UploadFileInfo;
}

let pickCounter = 0;

/**
 * Opens the gallery (or file chooser on web) for up to `limit` images, or the camera for
 * one. The camera permission is asked for before, by `ensureCameraPermission`.
 */
export async function pickPhotos(
  limit: number,
  source: PhotoSource = 'library',
): Promise<PickedPhoto[]> {
  if (limit < 1) return [];
  const result = await launchPicker(source, {
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    exif: true,
    quality: 1,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).map((asset) => ({
    key: `${Date.now()}-${pickCounter++}`,
    uri: asset.uri,
    // Only the date and place it was taken; everything else in EXIF is dropped here. The
    // place is kept in memory for grouping and never reaches `UploadFileInfo`.
    takenAt: exifTakenAt(asset.exif),
    location: exifLocation(asset.exif),
  }));
}

/** Re-encodes `source` as JPEG with its long side at most `maxSide` (never upscaled). */
async function encode(
  uri: string,
  maxSide: number,
  compress: number,
): Promise<{ uri: string; width: number; height: number; blob: Blob }> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const context = ImageManipulator.manipulate(original);
  const longSide = Math.max(original.width, original.height);
  if (longSide > maxSide) {
    context.resize(original.width >= original.height ? { width: maxSide } : { height: maxSide });
  }
  const image = await context.renderAsync();
  // Saving re-encodes the pixels only, so the file carries no EXIF (and no location).
  const saved = await image.saveAsync({ compress, format: SaveFormat.JPEG });
  const blob = await readFileBlob(saved.uri);
  return { uri: saved.uri, width: saved.width, height: saved.height, blob };
}

/**
 * Reads a local image into a Blob. On native, the global `fetch` is `expo/fetch`, which does
 * not read `file://` URIs into a usable Blob, so React Native's XHR (which does) is used there.
 */
export async function readFileBlob(uri: string): Promise<Blob> {
  if (Platform.OS === 'web') return (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.responseType = 'blob';
    request.onload = () => resolve(request.response as Blob);
    request.onerror = () => reject(new Error('photo_unreadable'));
    request.open('GET', uri);
    request.send();
  });
}

/** Compresses a picked photo (2048 px, JPEG 0.8) and makes its thumbnail (400 px, JPEG 0.7). */
export async function preparePhoto(picked: PickedPhoto): Promise<PreparedPhoto> {
  const photo = await encode(picked.uri, PHOTO_MAX_SIDE, 0.8);
  const thumb = await encode(photo.uri, THUMB_MAX_SIDE, 0.7);
  if (photo.blob.size > MAX_FILE_BYTES || thumb.blob.size > MAX_FILE_BYTES) {
    throw new Error('photo_too_large');
  }
  return {
    photo: photo.blob,
    thumb: thumb.blob,
    previewUri: thumb.uri,
    info: {
      byteSize: photo.blob.size,
      thumbByteSize: thumb.blob.size,
      width: photo.width,
      height: photo.height,
      takenAt: picked.takenAt,
    },
  };
}
