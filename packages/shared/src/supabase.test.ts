import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSupabaseClient } from './supabase';

describe('createSupabaseClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a client without touching the network', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const client = createSupabaseClient('http://127.0.0.1:54321', 'anon-key', {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    expect(typeof client.from).toBe('function');
    expect(typeof client.auth.getSession).toBe('function');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
