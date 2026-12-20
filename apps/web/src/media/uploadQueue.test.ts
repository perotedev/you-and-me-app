import type { UploadFileInfo } from 'shared';
import { describe, expect, it, vi } from 'vitest';

import type { PickedPhoto, PreparedPhoto } from './preparePhoto';
import type { UploadProvider, UploadSession } from './storage';

vi.mock('@/lib/supabase', () => ({ supabase: null }));

const { createUploadQueue } = await import('./uploadQueue');
const { StorageError } = await import('./storage');

const picked = (key: string): PickedPhoto => ({
  key,
  file: new Blob() as File,
  takenAt: null,
  location: null,
});
const prepared = (key: string): PreparedPhoto => ({
  photo: new Blob([key]),
  thumb: new Blob([key]),
  info: { byteSize: 1, thumbByteSize: 1, width: 1, height: 1, takenAt: null },
});

/** A provider that records calls; `failSend` fails the transfer of those media ids once. */
function fakeProvider(options: { failSend?: string[]; rejectOnComplete?: string[] } = {}) {
  const failSend = new Set(options.failSend);
  const rejectOnComplete = new Set(options.rejectOnComplete);
  let next = 0;
  const log = { reserved: [] as number[], sent: [] as string[], completed: [] as string[][] };
  const provider: UploadProvider = {
    createUploadSessions: (_target, files: UploadFileInfo[]) => {
      log.reserved.push(files.length);
      return Promise.resolve(
        files.map<UploadSession>(() => ({
          mediaId: `m${++next}`,
          photo: { kind: 'supabase', path: 'p', token: 't' },
          thumb: { path: 'p', token: 't' },
        })),
      );
    },
    upload: (session, _files, onProgress) => {
      log.sent.push(session.mediaId);
      if (failSend.delete(session.mediaId)) return Promise.reject(new Error('offline'));
      onProgress(1);
      return Promise.resolve();
    },
    complete: (ids) => {
      log.completed.push(ids);
      const failed = ids.filter((id) => rejectOnComplete.delete(id));
      return Promise.resolve({ ready: ids.filter((id) => !failed.includes(id)), failed });
    },
    remove: () => Promise.resolve(),
  };
  return { provider, log };
}

const queueWith = (provider: UploadProvider) => {
  const revoked: string[] = [];
  const queue = createUploadQueue({
    provider,
    prepare: (photo) => Promise.resolve(prepared(photo.key)),
    preview: (blob) => `blob:${blob.size}-${Math.random()}`,
    revoke: (url) => revoked.push(url),
  });
  return { queue, revoked };
};

describe('createUploadQueue', () => {
  it('prepares picked photos and makes them wait', async () => {
    const { queue } = queueWith(fakeProvider().provider);
    await queue.add(['a', 'b'].map(picked));
    expect(queue.getState().items.map((item) => item.status)).toEqual(['waiting', 'waiting']);
    expect(queue.getState().items.every((item) => item.previewUrl)).toBe(true);
  });

  it('marks a photo that cannot be prepared as failed', async () => {
    const queue = createUploadQueue({
      provider: fakeProvider().provider,
      prepare: () => Promise.reject(new Error('heic')),
      preview: () => null,
      revoke: () => undefined,
    });
    await queue.add([picked('a')]);
    expect(queue.getState().items[0]).toMatchObject({
      status: 'failed',
      error: 'media.errors.generic',
    });
  });

  it('retries only the failed transfer, reusing its reserved slot', async () => {
    const { provider, log } = fakeProvider({ failSend: ['m2'] });
    const { queue } = queueWith(provider);
    await queue.add(['a', 'b', 'c'].map(picked));

    await expect(queue.upload({ momentId: 'mo' })).resolves.toBe(false);
    expect(queue.getState().items.map((item) => item.status)).toEqual(['done', 'failed', 'done']);
    expect(queue.getState().items[1]?.error).toBe('media.errors.generic');

    await expect(queue.upload({ momentId: 'mo' })).resolves.toBe(true);
    expect(log.reserved).toEqual([3]);
    expect(log.sent).toEqual(['m1', 'm2', 'm3', 'm2']);
    expect(log.completed).toEqual([['m1', 'm3'], ['m2']]);
    expect(queue.getState().busy).toBe(false);
  });

  it('asks for a new slot after media-complete rejects a photo', async () => {
    const { provider, log } = fakeProvider({ rejectOnComplete: ['m1'] });
    const { queue } = queueWith(provider);
    await queue.add([picked('a')]);

    await expect(queue.upload({ milestoneId: 'mi' })).resolves.toBe(false);
    expect(queue.getState().items[0]).toMatchObject({
      status: 'failed',
      error: 'media.errors.uploadFailed',
    });
    await expect(queue.upload({ milestoneId: 'mi' })).resolves.toBe(true);
    expect(log.reserved).toEqual([1, 1]);
    expect(log.sent).toEqual(['m1', 'm2']);
  });

  it('reserves in requests of at most 20 photos', async () => {
    const { provider, log } = fakeProvider();
    const { queue } = queueWith(provider);
    await queue.add(Array.from({ length: 25 }, (_, index) => picked(`p${index}`)));
    await expect(queue.upload({ momentId: 'mo' })).resolves.toBe(true);
    expect(log.reserved).toEqual([20, 5]);
    expect(log.completed.map((batch) => batch.length)).toEqual([20, 5]);
  });

  it('marks a whole batch failed with the mapped key when the reservation is refused', async () => {
    const { provider } = fakeProvider();
    provider.createUploadSessions = () => Promise.reject(new StorageError('quota_exceeded'));
    const { queue } = queueWith(provider);
    await queue.add(['a', 'b'].map(picked));
    await expect(queue.upload({ momentId: 'mo' })).resolves.toBe(false);
    expect(queue.getState().items.map((item) => item.error)).toEqual([
      'media.errors.quotaExceeded',
      'media.errors.quotaExceeded',
    ]);
  });

  it('uploads only the given keys', async () => {
    const { provider, log } = fakeProvider();
    const { queue } = queueWith(provider);
    await queue.add(['a', 'b'].map(picked));
    await expect(queue.upload({ momentId: 'mo' }, ['b'])).resolves.toBe(true);
    expect(log.reserved).toEqual([1]);
    expect(queue.getState().items.map((item) => item.status)).toEqual(['waiting', 'done']);
  });

  it('drops only the stored photos with removeDone', async () => {
    const { provider } = fakeProvider({ failSend: ['m1'] });
    const { queue, revoked } = queueWith(provider);
    await queue.add(['a', 'b'].map(picked));
    await queue.upload({ momentId: 'mo' });
    queue.removeDone();
    expect(queue.getState().items.map((item) => item.key)).toEqual(['a']);
    expect(revoked).toHaveLength(1);
  });

  it('frees previews on remove and clear', async () => {
    const { queue, revoked } = queueWith(fakeProvider().provider);
    await queue.add(['a', 'b', 'c'].map(picked));
    queue.remove('a');
    expect(revoked).toHaveLength(1);
    queue.clear();
    expect(revoked).toHaveLength(3);
    expect(queue.getState().items).toEqual([]);
  });
});
