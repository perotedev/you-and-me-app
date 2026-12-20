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
        maybeSingle: () => reply(`from:${table}`),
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

const { disconnectDrive, fetchDrive, fetchDriveQuota, fetchUsage, startDriveConnection } =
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
  it('reads who connected the couple Drive', async () => {
    answers.set('from:drive_connections', { data: { connected_by: 'ana' } });
    expect(await fetchDrive('c1')).toEqual({ connectedBy: 'ana' });
    expect(calls).toEqual([
      'select:drive_connections:connected_by',
      'eq:couple_id=c1',
      'eq:status=connected',
    ]);
  });

  it('reads no Drive as null and an error as undefined', async () => {
    expect(await fetchDrive('c1')).toBeNull();
    answers.set('from:drive_connections', { error: { message: 'boom' } });
    expect(await fetchDrive('c1')).toBeUndefined();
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

  it('throws not_connector for the other member', async () => {
    answers.set('drive-connect', { error: httpError({ error: 'not_connector' }) });
    const failure = await disconnectDrive().catch((error: unknown) => error);
    expect((failure as InstanceType<typeof StorageError>).code).toBe('not_connector');
  });
});

describe('Drive space', () => {
  it('reads the space of the connected Drive', async () => {
    answers.set('drive-connect', { data: { connected: true, limit: 1000, usage: 250 } });
    expect(await fetchDriveQuota()).toEqual({ connected: true, limit: 1000, usage: 250 });
    expect(calls).toEqual(['invoke:drive-connect:{"action":"quota"}']);
  });

  it('reads no Drive and an unlimited account', async () => {
    answers.set('drive-connect', { data: { connected: false } });
    expect(await fetchDriveQuota()).toEqual({ connected: false });
    answers.set('drive-connect', { data: { connected: true, limit: null, usage: 5 } });
    expect(await fetchDriveQuota()).toEqual({ connected: true, limit: null, usage: 5 });
  });

  it('throws drive_unavailable when the access is gone', async () => {
    answers.set('drive-connect', { error: httpError({ error: 'drive_unavailable' }) });
    const failure = await fetchDriveQuota().catch((error: unknown) => error);
    expect((failure as InstanceType<typeof StorageError>).code).toBe('drive_unavailable');
  });

  it('refuses an answer of the wrong shape', async () => {
    answers.set('drive-connect', { data: { connected: true, limit: 'a lot', usage: 5 } });
    await expect(fetchDriveQuota()).rejects.toBeInstanceOf(StorageError);
  });
});
