import { z } from 'zod';

const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
  VITE_VAPID_PUBLIC_KEY: z.string().default(''),
});

/** Public build values (the anon key and the VAPID public key are meant to be public). */
export const env = schema.safeParse(import.meta.env);
