import { describe, expect, it } from 'vitest';
import { envSchema } from './env';

const valid = {
  EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
};

function messages(input: Record<string, unknown>): string[] {
  const result = envSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe('envSchema', () => {
  it('accepts valid variables', () => {
    expect(envSchema.parse(valid)).toEqual(valid);
  });

  it('reports missing variables', () => {
    expect(messages({})).toEqual([
      'EXPO_PUBLIC_SUPABASE_URL is required',
      'EXPO_PUBLIC_SUPABASE_ANON_KEY is required',
    ]);
  });

  it('rejects an empty anon key', () => {
    expect(messages({ ...valid, EXPO_PUBLIC_SUPABASE_ANON_KEY: '' })).toEqual([
      'EXPO_PUBLIC_SUPABASE_ANON_KEY is required',
    ]);
  });

  it('rejects an invalid URL', () => {
    expect(messages({ ...valid, EXPO_PUBLIC_SUPABASE_URL: 'not a url' })).toEqual([
      'EXPO_PUBLIC_SUPABASE_URL must be a valid URL',
    ]);
  });
});
