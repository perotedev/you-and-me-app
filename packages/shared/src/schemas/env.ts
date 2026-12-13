import { z } from 'zod';

/** Public environment variables the app needs to reach Supabase. */
export const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.url({
    error: (issue) =>
      issue.input === undefined
        ? 'EXPO_PUBLIC_SUPABASE_URL is required'
        : 'EXPO_PUBLIC_SUPABASE_URL must be a valid URL',
  }),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ error: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required' })
    .min(1, { error: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required' }),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return envSchema.parse(source);
}
