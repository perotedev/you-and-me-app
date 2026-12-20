import { SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Answer {
  data?: unknown;
  error?: unknown;
}

const answers = new Map<string, Answer>();
const calls: string[] = [];
const reply = (name: string) => {
  const answer = answers.get(name) ?? {};
  return Promise.resolve({ data: answer.data ?? null, error: answer.error ?? null });
};

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (name: string, args: unknown) => {
      calls.push(`rpc:${name}:${JSON.stringify(args)}`);
      return reply(name);
    },
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        order: () => reply(`from:${table}`),
      };
      return chain;
    },
    functions: {
      invoke: (name: string, options: { body: unknown }) => {
        calls.push(`invoke:${name}:${JSON.stringify(options.body)}`);
        return reply(name);
      },
    },
  },
}));

const { hasRoomFor, invoke, mediaUploads, uploadErrorKey } = await import('./upload');
const { StorageError } = await import('./storage');

/** A functions error as supabase-js gives it: the response in `context`. */
const httpError = (body: unknown) => ({
  context: new Response(JSON.stringify(body), { status: 400 }),
});

beforeEach(() => {
  answers.clear();
  calls.length = 0;
});

describe('invoke and error keys', () => {
  it('maps a known server code to its translation key', async () => {
    answers.set('media-upload', { error: httpError({ error: 'quota_exceeded' }) });
    const failure = await invoke('media-upload', {}).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(StorageError);
    expect(uploadErrorKey(failure)).toBe('media.errors.quotaExceeded');
  });

  it('maps upload_mismatch, not_member and too_many_files', () => {
    expect(uploadErrorKey(new StorageError('upload_mismatch'))).toBe('media.errors.uploadFailed');
    expect(uploadErrorKey(new StorageError('not_member'))).toBe('media.errors.notMember');
    expect(uploadErrorKey(new StorageError('too_many_files'))).toBe('media.errors.tooManyFiles');
  });

  it('falls back to the generic key for unknown codes, odd answers and other errors', async () => {
    answers.set('media-upload', { error: httpError({ error: 'something_else' }) });
    expect(uploadErrorKey(await invoke('media-upload', {}).catch((e: unknown) => e))).toBe(
      'media.errors.generic',
    );
    answers.set('media-upload', { error: new Error('network') });
    expect(uploadErrorKey(await invoke('media-upload', {}).catch((e: unknown) => e))).toBe(
      'media.errors.generic',
    );
    answers.set('media-upload', {});
    expect(uploadErrorKey(await invoke('media-upload', {}).catch((e: unknown) => e))).toBe(
      'media.errors.generic',
    );
    expect(uploadErrorKey(new Error('boom'))).toBe('media.errors.generic');
  });
});

describe('mediaUploads', () => {
  it('reserves with the target and the file details', async () => {
    const uploads = [{ mediaId: 'm1', photo: { kind: 'supabase', path: 'p', token: 't' } }];
    answers.set('media-upload', { data: { uploads } });
    const info = { byteSize: 10, thumbByteSize: 2, width: 4, height: 3, takenAt: null };
    await expect(mediaUploads.createUploadSessions({ momentId: 'mo1' }, [info])).resolves.toEqual(
      uploads,
    );
    expect(calls).toEqual([
      `invoke:media-upload:${JSON.stringify({ momentId: 'mo1', files: [info] })}`,
    ]);
  });

  it('completes and removes by media id, and sends nothing for an empty removal', async () => {
    answers.set('media-complete', { data: { ready: ['m1'], failed: [] } });
    answers.set('media-remove', { data: { removed: ['m1'] } });
    await mediaUploads.complete(['m1']);
    await mediaUploads.remove([]);
    await mediaUploads.remove(['m1']);
    expect(calls).toEqual([
      'invoke:media-complete:{"mediaIds":["m1"]}',
      'invoke:media-remove:{"mediaIds":["m1"]}',
    ]);
  });
});

describe('hasRoomFor', () => {
  it('always has room with any connected Drive', async () => {
    answers.set('from:drive_connections', { data: [{ connected_by: 'u1' }] });
    await expect(hasRoomFor('c1', 10 ** 12)).resolves.toBe(true);
    answers.set('from:drive_connections', {
      data: [{ connected_by: 'u1' }, { connected_by: 'u2' }],
    });
    await expect(hasRoomFor('c1', 10 ** 12)).resolves.toBe(true);
    expect(calls).toEqual([]);
  });

  it('checks the Supabase quota otherwise', async () => {
    answers.set('media_usage', { data: SUPABASE_STORAGE_QUOTA_BYTES - 100 });
    await expect(hasRoomFor('c1', 100)).resolves.toBe(true);
    await expect(hasRoomFor('c1', 101)).resolves.toBe(false);
  });

  it('is unknown when the usage cannot be read', async () => {
    answers.set('media_usage', { error: { message: 'x' } });
    await expect(hasRoomFor('c1', 1)).resolves.toBeUndefined();
    answers.set('from:drive_connections', { error: { message: 'x' } });
    await expect(hasRoomFor('c1', 1)).resolves.toBeUndefined();
  });
});
