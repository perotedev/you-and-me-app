import { beforeEach, describe, expect, it, vi } from 'vitest';

let answer: { data: unknown; error: unknown } = { data: null, error: null };
const calls: string[] = [];

vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: (name: string, options: { body: unknown }) => {
        calls.push(`invoke:${name}:${JSON.stringify(options.body)}`);
        return Promise.resolve(answer);
      },
    },
  },
}));
vi.mock('@/push/push', () => ({ turnOff: () => Promise.resolve() }));

const { deleteAccount } = await import('./deleteAccount');

beforeEach(() => {
  answer = { data: null, error: null };
  calls.length = 0;
});

describe('deleteAccount', () => {
  it('asks the function to delete the account, with the confirmation', async () => {
    answer = { data: { deleted: true }, error: null };
    expect(await deleteAccount()).toBe(true);
    expect(calls).toEqual(['invoke:delete-account:{"confirm":true}']);
  });

  it('fails on an error', async () => {
    answer = { data: null, error: new Error('delete_failed') };
    expect(await deleteAccount()).toBe(false);
  });

  it('fails when the answer does not say deleted', async () => {
    answer = { data: { deleted: false }, error: null };
    expect(await deleteAccount()).toBe(false);
  });
});
