import { describe, expect, it } from 'vitest';

import { mediaErrorKey } from './errors';
import { exifTakenAt } from './exif';
import { formatBytes } from './format';
import {
  hasJpegSignature,
  MAX_PHOTOS_PER_UPLOAD,
  mediaCompleteRequestSchema,
  mediaUploadRequestSchema,
  SUPABASE_STORAGE_QUOTA_BYTES,
} from './schemas';

const file = { byteSize: 400_000, thumbByteSize: 30_000, width: 2048, height: 1536, takenAt: null };
const momentId = '7c2b4a52-2d5e-4c4f-9f43-7d3c0f1e2a11';

describe('quota', () => {
  it('is 50 MB', () => {
    expect(SUPABASE_STORAGE_QUOTA_BYTES).toBe(52_428_800);
  });
});

describe('mediaUploadRequestSchema', () => {
  it('accepts up to 20 files', () => {
    const files = Array.from({ length: MAX_PHOTOS_PER_UPLOAD }, () => file);
    expect(mediaUploadRequestSchema.safeParse({ momentId, files }).success).toBe(true);
    expect(mediaUploadRequestSchema.safeParse({ milestoneId: momentId, files }).success).toBe(true);
  });

  it('accepts a taken-at timestamp', () => {
    const parsed = mediaUploadRequestSchema.safeParse({
      momentId,
      files: [{ ...file, takenAt: '2024-06-12T18:30:05.000Z' }],
    });
    expect(parsed.success).toBe(true);
  });

  it.each([
    ['no files', { momentId, files: [] }],
    ['21 files', { momentId, files: Array.from({ length: 21 }, () => file) }],
    ['a bad moment id', { momentId: 'x', files: [file] }],
    ['a bad milestone id', { milestoneId: 'x', files: [file] }],
    ['both a moment and a milestone', { momentId, milestoneId: momentId, files: [file] }],
    ['neither a moment nor a milestone', { files: [file] }],
    ['a photo over 2048 px', { momentId, files: [{ ...file, width: 4000 }] }],
    ['a file over 5 MB', { momentId, files: [{ ...file, byteSize: 6 * 1024 * 1024 }] }],
    ['an empty thumbnail', { momentId, files: [{ ...file, thumbByteSize: 0 }] }],
    ['a bad date', { momentId, files: [{ ...file, takenAt: 'yesterday' }] }],
  ])('refuses %s', (_name, body) => {
    expect(mediaUploadRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('mediaCompleteRequestSchema', () => {
  it('needs 1 to 20 ids', () => {
    expect(mediaCompleteRequestSchema.safeParse({ mediaIds: [momentId] }).success).toBe(true);
    expect(mediaCompleteRequestSchema.safeParse({ mediaIds: [] }).success).toBe(false);
    expect(mediaCompleteRequestSchema.safeParse({ mediaIds: ['nope'] }).success).toBe(false);
  });
});

describe('mediaErrorKey', () => {
  it.each([
    ['quota_exceeded', 'media.errors.quotaExceeded'],
    ['too_many_files', 'media.errors.tooManyFiles'],
    ['not_member', 'media.errors.notMember'],
    ['upload_mismatch', 'media.errors.uploadFailed'],
  ])('maps %s to %s', (code, key) => {
    expect(mediaErrorKey(code)).toBe(key);
  });

  it.each([null, undefined, '', 'constructor', 'boom'])('falls back for %j', (code) => {
    expect(mediaErrorKey(code)).toBe('media.errors.generic');
  });
});

describe('formatBytes', () => {
  it('shows megabytes with the locale separators', () => {
    expect(formatBytes(12 * 1024 * 1024, 'en-US')).toBe('12 MB');
    expect(formatBytes(11.5 * 1024 * 1024, 'en-US')).toBe('12 MB');
    expect(formatBytes(1.5 * 1024 * 1024, 'pt-BR')).toBe('1,5 MB');
  });

  it('shows kilobytes under 1 MB', () => {
    expect(formatBytes(400 * 1024, 'en-US')).toBe('400 kB');
  });

  it('shows gigabytes and terabytes for Drive sizes', () => {
    const GB = 1024 ** 3;
    expect(formatBytes(15 * GB, 'en-US')).toBe('15 GB');
    expect(formatBytes(3.2 * GB, 'pt-BR')).toBe('3,2 GB');
    expect(formatBytes(2 * 1024 * GB, 'en-US')).toBe('2 TB');
    expect(formatBytes(1023 * 1024 * 1024, 'en-US')).toBe('1,023 MB');
  });
});

describe('exifTakenAt', () => {
  it('reads DateTimeOriginal as local time', () => {
    expect(exifTakenAt({ DateTimeOriginal: '2024:06:12 18:30:05', GPSLatitude: 41.1 })).toBe(
      new Date(2024, 5, 12, 18, 30, 5).toISOString(),
    );
  });

  it('falls back to DateTime', () => {
    expect(exifTakenAt({ DateTime: '2023:02:14 09:00:00' })).toBe(
      new Date(2023, 1, 14, 9, 0, 0).toISOString(),
    );
  });

  it.each([
    null,
    undefined,
    {},
    { DateTimeOriginal: '0000:00:00 00:00:00' },
    { DateTimeOriginal: '2024:13:01 10:00:00' },
    { DateTimeOriginal: 42 },
  ])('returns null for %j', (exif) => {
    expect(exifTakenAt(exif)).toBeNull();
  });
});

describe('hasJpegSignature', () => {
  it('accepts the start of a JPEG', () => {
    expect(hasJpegSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe(true);
    expect(hasJpegSignature(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(true);
  });

  it('rejects anything else', () => {
    expect(hasJpegSignature(new TextEncoder().encode('[object Blob]'))).toBe(false);
    expect(hasJpegSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
    expect(hasJpegSignature(new Uint8Array([0xff, 0xd8]))).toBe(false);
    expect(hasJpegSignature(new Uint8Array([]))).toBe(false);
  });
});
