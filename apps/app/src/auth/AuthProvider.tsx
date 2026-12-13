import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import type { Session, Tables, User } from 'shared';

import { fetchCouple, type Couple } from '@/couple/fetchCouple';
import { clearPendingCode } from '@/couple/pendingInvite';
import { supabase } from '@/lib/supabase';

export type Profile = Tables<'profiles'>;

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** The signed-in user's profile row, or null when signed out or not loaded. */
  profile: Profile | null;
  /** True only until the first session (and its profile) is known. */
  isLoading: boolean;
  /** Reloads the profile, e.g. after the name step saves it. */
  refreshProfile: () => Promise<void>;
  /** The user's couple, or null when they have none (or are signed out). */
  couple: Couple | null;
  /** Reloads the couple after create, join, edit, invite and leave. */
  refreshCouple: () => Promise<void>;
}

/**
 * Session, profile and couple are published together, so route guards never see one
 * without the others.
 */
interface AuthState {
  session: Session | null;
  profile: Profile | null;
  couple: Couple | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  // The row is created by a trigger with the account, so an error here is transient
  // (network); the screens treat a missing profile as "name step needed".
  if (error) return null;
  return data;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // undefined = not known yet.
  const [state, setState] = useState<AuthState | undefined>(
    supabase ? undefined : { session: null, profile: null, couple: null },
  );

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    // Each event gets a number; a slower profile fetch never overwrites a newer event.
    let latest = 0;

    // Fires INITIAL_SESSION right away, then every sign-in, sign-out and token refresh.
    const { data } = client.auth.onAuthStateChange((authEvent, session) => {
      const event = ++latest;
      if (authEvent === 'SIGNED_OUT') void clearPendingCode();
      // Deferred: calling Supabase inside this callback can deadlock the auth client.
      setTimeout(() => {
        void (async () => {
          const userId = session?.user.id;
          const [profile, couple] = userId
            ? await Promise.all([fetchProfile(userId), fetchCouple(userId)])
            : [null, null];
          if (!active || event !== latest) return;
          setState((current) => ({
            session,
            profile,
            // On a network error keep the couple already shown for the same user.
            couple:
              couple === undefined
                ? current?.session?.user.id === userId
                  ? (current?.couple ?? null)
                  : null
                : couple,
          }));
        })();
      }, 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = state?.session?.user.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const profile = await fetchProfile(userId);
    setState((current) =>
      current?.session?.user.id === userId ? { ...current, profile } : current,
    );
  }, [userId]);

  const refreshCouple = useCallback(async () => {
    if (!userId) return;
    const couple = await fetchCouple(userId);
    if (couple === undefined) return;
    setState((current) =>
      current?.session?.user.id === userId ? { ...current, couple } : current,
    );
  }, [userId]);

  // A pending invite code is of no use once there is a couple (created, joined or already
  // a member when the link was opened).
  const coupleId = state?.couple?.id ?? null;
  useEffect(() => {
    if (coupleId) void clearPendingCode();
  }, [coupleId]);

  // Coming back to the app: the partner may have joined, edited or left meanwhile.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void refreshCouple();
    });
    return () => subscription.remove();
  }, [refreshCouple]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session: state?.session ?? null,
      user: state?.session?.user ?? null,
      profile: state?.profile ?? null,
      isLoading: state === undefined,
      refreshProfile,
      couple: state?.couple ?? null,
      refreshCouple,
    }),
    [state, refreshProfile, refreshCouple],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
