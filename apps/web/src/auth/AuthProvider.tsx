import { createContext, useContext, useEffect, useState } from 'react';
import { localeSchema, type Session, type Tables } from 'shared';

import { i18n } from '@/i18n';
import { supabase } from '@/lib/supabase';

export type Profile = Tables<'profiles'>;

export interface Couple {
  id: string;
  name: string;
  /** Both members' profiles, the signed-in member first. */
  members: Profile[];
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  /** Null when the person has no couple; undefined when it could not be loaded. */
  couple: Couple | null | undefined;
}

const AuthContext = createContext<AuthState | null>(null);

async function load(userId: string): Promise<Pick<AuthState, 'profile' | 'couple'>> {
  if (!supabase) return { profile: null, couple: null };
  const [profile, membership] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('couple_members').select('couple_id').eq('user_id', userId).maybeSingle(),
  ]);
  if (membership.error) return { profile: profile.data ?? null, couple: undefined };
  if (!membership.data) return { profile: profile.data ?? null, couple: null };
  const coupleId = membership.data.couple_id;
  const [couple, members] = await Promise.all([
    supabase.from('couples').select('id, name').eq('id', coupleId).maybeSingle(),
    supabase.from('couple_members').select('user_id').eq('couple_id', coupleId),
  ]);
  if (couple.error || members.error) return { profile: profile.data ?? null, couple: undefined };
  if (!couple.data) return { profile: profile.data ?? null, couple: null };
  const profiles = await supabase
    .from('profiles')
    .select('*')
    .in(
      'id',
      members.data.map((member) => member.user_id),
    );
  if (profiles.error) return { profile: profile.data ?? null, couple: undefined };
  const ordered = [...profiles.data].sort((a) => (a.id === userId ? -1 : 1));
  return {
    profile: profile.data ?? null,
    couple: { id: couple.data.id, name: couple.data.name, members: ordered },
  };
}

/** Session, profile and couple, published together; undefined until the first is known. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState | undefined>(
    supabase ? undefined : { session: null, profile: null, couple: null },
  );

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let latest = 0;
    let active = true;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const event = ++latest;
      // Deferred: calling Supabase inside this callback can deadlock the auth client.
      setTimeout(() => {
        void (async () => {
          const loaded = session ? await load(session.user.id) : { profile: null, couple: null };
          if (!active || event !== latest) return;
          const locale = localeSchema.safeParse(loaded.profile?.locale);
          if (locale.success && locale.data !== i18n.language) {
            await i18n.changeLanguage(locale.data);
            document.documentElement.lang = locale.data;
          }
          setState({ session, ...loaded });
        })();
      }, 0);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state ?? null}>{children}</AuthContext.Provider>;
}

/** The auth state, or null while it is still being read. */
export function useAuth(): AuthState | null {
  return useContext(AuthContext);
}
