import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Answer {
  data?: unknown;
  error?: unknown;
}

/** The answer of the next RPC or function call, by name. */
const answers = new Map<string, Answer>();
const calls: string[] = [];

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (name: string, args: unknown) => {
      calls.push(`rpc:${name}:${JSON.stringify(args)}`);
      const answer = answers.get(name) ?? {};
      return Promise.resolve({ data: answer.data ?? null, error: answer.error ?? null });
    },
    functions: {
      invoke: (name: string, options: { body: unknown }) => {
        calls.push(`invoke:${name}:${JSON.stringify(options.body)}`);
        const answer = answers.get(name) ?? {};
        return Promise.resolve({ data: answer.data ?? null, error: answer.error ?? null });
      },
    },
  },
}));

vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

const { acceptInvite, createCouple, leaveCouple, sendInviteEmail, setCounterStart, updateCouple } =
  await import('./actions');
const { clearPendingCode, loadPendingCode, savePendingCode } = await import('./pendingCode');

beforeEach(() => {
  answers.clear();
  calls.length = 0;
});

describe('acceptInvite', () => {
  it('joins when the database returns the couple', async () => {
    answers.set('accept_invite', { data: 'couple-id' });
    expect(await acceptInvite('K7QM3XRP')).toEqual({ error: null, data: null });
  });

  it('treats a null answer as an unusable invite', async () => {
    expect(await acceptInvite('K7QM3XRP')).toEqual({ error: 'couple.errors.invalidInvite' });
  });

  it('maps database error codes and never shows server text', async () => {
    answers.set('accept_invite', { error: { message: 'already_in_couple' } });
    expect(await acceptInvite('K7QM3XRP')).toEqual({ error: 'couple.errors.alreadyInCouple' });
    answers.set('accept_invite', { error: { message: 'duplicate key value violates…' } });
    expect(await acceptInvite('K7QM3XRP')).toEqual({ error: 'couple.errors.generic' });
  });
});

describe('createCouple', () => {
  it('sends the stage of the first chapter', async () => {
    await createCouple({ name: 'Ana & Bia', startedOn: '2021-03-10' }, 'engaged');
    expect(calls).toEqual([
      'rpc:create_couple:{"name":"Ana & Bia","started_on":"2021-03-10","stage":"engaged"}',
    ]);
  });

  it('sends no stage when none is chosen, so no chapter is created', async () => {
    await createCouple({ name: 'Ana & Bia', startedOn: '2021-03-10' });
    expect(calls).toEqual(['rpc:create_couple:{"name":"Ana & Bia","started_on":"2021-03-10"}']);
  });
});

describe('updateCouple', () => {
  it('sends the space id, name and date', async () => {
    await updateCouple('c1', { name: 'Ana & Bia', startedOn: '2026-11-18' });
    expect(calls).toEqual([
      'rpc:update_couple:{"couple_id":"c1","name":"Ana & Bia","started_on":"2026-11-18"}',
    ]);
  });

  it('maps errors to keys', async () => {
    answers.set('update_couple', { error: { message: 'future_date' } });
    expect(await updateCouple('c1', { name: 'A', startedOn: '2026-11-18' })).toEqual({
      error: 'couple.errors.futureDate',
    });
  });
});

describe('leaveCouple', () => {
  it('leaves the given space and says whether it stays with the partner', async () => {
    answers.set('leave_couple', { data: 'left' });
    expect(await leaveCouple('c1')).toEqual({ error: null, data: 'left' });
    expect(calls).toEqual(['rpc:leave_couple:{"couple_id":"c1"}']);
  });

  it('says when the space was deleted because the caller was the last member', async () => {
    answers.set('leave_couple', { data: 'deleted' });
    expect(await leaveCouple('c1')).toEqual({ error: null, data: 'deleted' });
  });

  it('maps not_member and other errors to keys', async () => {
    answers.set('leave_couple', { error: { message: 'not_member' } });
    expect(await leaveCouple('c1')).toEqual({ error: 'couple.errors.notMember' });
    answers.set('leave_couple', { error: { message: 'connection lost' } });
    expect(await leaveCouple('c1')).toEqual({ error: 'couple.errors.generic' });
  });
});

describe('setCounterStart', () => {
  it('sends the chosen chapter', async () => {
    await setCounterStart('c1', 'ch1');
    expect(calls).toEqual(['rpc:set_counter_start:{"couple_id":"c1","chapter_id":"ch1"}']);
  });

  it('sends no chapter to count from "Together since"', async () => {
    await setCounterStart('c1', null);
    expect(calls).toEqual(['rpc:set_counter_start:{"couple_id":"c1"}']);
  });

  it('maps errors to keys', async () => {
    answers.set('set_counter_start', { error: { message: 'not_member' } });
    expect(await setCounterStart('c1', null)).toEqual({ error: 'couple.errors.notMember' });
  });
});

describe('sendInviteEmail', () => {
  it('sends the web invite link base', async () => {
    answers.set('send-invite', { data: { code: 'K7QM3XRP', expiresAt: '2026-12-26' } });
    const result = await sendInviteEmail('c1', 'bia@example.com', 'pt-BR');
    expect(result).toEqual({
      error: null,
      data: { code: 'K7QM3XRP', expiresAt: '2026-12-26', email: 'bia@example.com' },
    });
    expect(calls[0]).toContain('"linkBase":"https://example.test/invite/"');
  });

  it('returns the invite with the error when only the e-mail failed', async () => {
    const context = new Response(
      JSON.stringify({ error: 'email_failed', code: 'K7QM3XRP', expiresAt: '2026-12-26' }),
    );
    answers.set('send-invite', { error: { context } });
    expect(await sendInviteEmail('c1', 'bia@example.com', 'en')).toEqual({
      error: 'couple.errors.emailFailed',
      invite: { code: 'K7QM3XRP', expiresAt: '2026-12-26', email: null },
    });
  });
});

describe('pending code', () => {
  it('keeps at most 20 characters and clears', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
    savePendingCode('K7QM-3XRP-0123456789-extra');
    expect(loadPendingCode()).toBe('K7QM-3XRP-0123456789');
    clearPendingCode();
    expect(loadPendingCode()).toBeNull();
  });
});
