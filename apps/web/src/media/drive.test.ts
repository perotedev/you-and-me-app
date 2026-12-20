import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
        select: (columns: string) => (calls.push(`select:${table}:${columns}`), chain),
        eq: (column: string, value: string) => (calls.push(`eq:${column}=${value}`), chain),
        order: (column: string) => (calls.push(`order:${column}`), reply(`from:${table}`)),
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

const { disconnectDrive, fetchDriveQuota, fetchDrives, fetchUsage, startDriveConnection } =
  await import('./drive');
const { StorageError } = await import('./storage');

const httpError = (body: unknown) => ({
  context: new Response(JSON.stringify(body), { status: 409 }),
});

/** A tab as `window.open` returns it. */
function fakeTab() {
  return { location: { href: '' }, opener: {} as unknown, close: vi.fn() };
}

const assign = vi.fn();

beforeEach(() => {
  answers.clear();
  calls.length = 0;
  assign.mockClear();
  vi.stubGlobal('window', { open: vi.fn(), location: { assign } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('reads', () => {
  it('reads who connected each of the couple Drives, oldest first', async () => {
    answers.set('from:drive_connections', {
      data: [{ connected_by: 'ana' }, { connected_by: 'bia' }],
    });
    expect(await fetchDrives('c1')).toEqual([{ connectedBy: 'ana' }, { connectedBy: 'bia' }]);
    expect(calls).toEqual([
      'select:drive_connections:connected_by',
      'eq:couple_id=c1',
      'eq:status=connected',
      'order:connected_at',
    ]);
  });

  it('reads one Drive, none as an empty list, and an error as undefined', async () => {
    answers.set('from:drive_connections', { data: [{ connected_by: 'ana' }] });
    expect(await fetchDrives('c1')).toEqual([{ connectedBy: 'ana' }]);
    answers.set('from:drive_connections', { data: [] });
    expect(await fetchDrives('c1')).toEqual([]);
    answers.set('from:drive_connections', { data: [{ connected_by: null }] });
    expect(await fetchDrives('c1')).toEqual([]);
    answers.set('from:drive_connections', { error: { message: 'boom' } });
    expect(await fetchDrives('c1')).toBeUndefined();
  });

  it('reads the usage as a number, undefined on error', async () => {
    answers.set('media_usage', { data: '1234' });
    expect(await fetchUsage('c1')).toBe(1234);
    expect(calls).toEqual(['rpc:media_usage:{"target":"c1"}']);
    answers.set('media_usage', { error: { message: 'boom' } });
    expect(await fetchUsage('c1')).toBeUndefined();
  });
});

describe('connect', () => {
  it('opens a tab during the tap and sends it to Google', async () => {
    const tab = fakeTab();
    vi.mocked(window.open).mockReturnValue(tab as unknown as Window);
    answers.set('drive-connect', { data: { url: 'https://accounts.google.com/o/oauth2/x' } });
    await startDriveConnection();
    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(calls).toEqual(['invoke:drive-connect:{"action":"start"}']);
    expect(tab.opener).toBeNull();
    expect(tab.location.href).toBe('https://accounts.google.com/o/oauth2/x');
    expect(assign).not.toHaveBeenCalled();
  });

  it('closes the tab and throws the server code when the start fails', async () => {
    const tab = fakeTab();
    vi.mocked(window.open).mockReturnValue(tab as unknown as Window);
    answers.set('drive-connect', { error: httpError({ error: 'already_connected' }) });
    const failure = await startDriveConnection().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(StorageError);
    expect((failure as InstanceType<typeof StorageError>).code).toBe('already_connected');
    expect(tab.close).toHaveBeenCalled();
  });

  it('goes to Google in this page when no tab opens', async () => {
    vi.mocked(window.open).mockReturnValue(null);
    answers.set('drive-connect', { data: { url: 'https://accounts.google.com/o/oauth2/x' } });
    await startDriveConnection();
    expect(assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/x');
  });

  it('refuses an answer that is not a Google URL', async () => {
    const tab = fakeTab();
    vi.mocked(window.open).mockReturnValue(tab as unknown as Window);
    answers.set('drive-connect', { data: { url: 'https://example.com/x' } });
    await expect(startDriveConnection()).rejects.toBeInstanceOf(StorageError);
    expect(tab.close).toHaveBeenCalled();
  });
});

describe('disconnect', () => {
  it('asks the function to disconnect', async () => {
    answers.set('drive-connect', { data: { disconnected: true } });
    await disconnectDrive();
    expect(calls).toEqual(['invoke:drive-connect:{"action":"disconnect"}']);
  });

  it('throws not_connected when the caller has no Drive of their own', async () => {
    answers.set('drive-connect', { error: httpError({ error: 'not_connected' }) });
    const failure = await disconnectDrive().catch((error: unknown) => error);
    expect((failure as InstanceType<typeof StorageError>).code).toBe('not_connected');
  });
});

describe('Drive space', () => {
  const ana = 'a0000000-0000-0000-0000-00000000000a';
  const bia = 'b0000000-0000-0000-0000-00000000000b';

  it('reads the space of every connected Drive', async () => {
    answers.set('drive-connect', {
      data: {
        drives: [
          { connectedBy: ana, limit: 1000, usage: 250 },
          { connectedBy: bia, limit: null, usage: 5 },
        ],
      },
    });
    expect(await fetchDriveQuota()).toEqual([
      { connectedBy: ana, limit: 1000, usage: 250 },
      { connectedBy: bia, limit: null, usage: 5 },
    ]);
    expect(calls).toEqual(['invoke:drive-connect:{"action":"quota"}']);
  });

  it('reads no Drive and a Drive that could not be read', async () => {
    answers.set('drive-connect', { data: { drives: [] } });
    expect(await fetchDriveQuota()).toEqual([]);
    answers.set('drive-connect', { data: { drives: [{ connectedBy: ana, failed: true }] } });
    expect(await fetchDriveQuota()).toEqual([{ connectedBy: ana, failed: true }]);
  });

  it('throws the function error', async () => {
    answers.set('drive-connect', { error: httpError({ error: 'not_member' }) });
    const failure = await fetchDriveQuota().catch((error: unknown) => error);
    expect((failure as InstanceType<typeof StorageError>).code).toBe('not_member');
  });

  it('refuses an answer of the wrong shape', async () => {
    answers.set('drive-connect', { data: { connected: true, limit: 10, usage: 5 } });
    await expect(fetchDriveQuota()).rejects.toBeInstanceOf(StorageError);
    answers.set('drive-connect', {
      data: { drives: [{ connectedBy: ana, limit: 'a lot', usage: 5 }] },
    });
    await expect(fetchDriveQuota()).rejects.toBeInstanceOf(StorageError);
  });
});
