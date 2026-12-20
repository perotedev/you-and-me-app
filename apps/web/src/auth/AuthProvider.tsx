import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, Tables } from 'shared';

import { clearPendingCode } from '@/couple/pendingCode';
import { applyAccountLanguage } from '@/i18n';
import { supabase } from '@/lib/supabase';

export type Profile = Tables<'profiles'>;

/** The pending invite as members see it: never its code (see the `couple-invite` spec). */
export interface PendingInvite {
  id: string;
  email: string | null;
  expiresAt: string;
}

export interface Couple {
  id: string;
  name: string;
  startedOn: string;
  /** The chapter the Home counter counts from; null counts from `startedOn`. */
  counterChapterId: string | null;
  /** Set while a partner is in the space; cleared when they leave. */
  partnerJoinedAt: string | null;
  /** True when a partner left and only they can be invited back. */
  hasFormerPartner: boolean;
  /** Both members' profiles, the signed-in member first. */
  members: Profile[];
  pendingInvite: PendingInvite | null;
}

/**
 * A space with one member can invite while it has no partner: one that never had a partner,
 * or one whose partner left (then only that person can accept).
 */
export function canInvite(couple: Couple): boolean {
  return couple.partnerJoinedAt === null && couple.members.length < 2;
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  /** Null when the person has no couple; undefined when it could not be loaded. */
  couple: Couple | null | undefined;
}

export interface AuthValue extends AuthState {
  /** Loads the profile and couple again, after the member changes a setting. */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

async function load(userId: string): Promise<Pick<AuthState, 'profile' | 'couple'>> {
  if (!supabase) return { profile: null, couple: null };
  const [profile, membership] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('couple_members').select('couple_id').eq('user_id', userId).maybeSingle(),
  ]);
  if (membership.error) return { profile: profile.data ?? null, couple: undefined };
  if (!membership.data) return { profile: profile.data ?? null, couple: null };
  const coupleId = membership.data.couple_id;
  const [couple, members, invite] = await Promise.all([
    supabase
      .from('couples')
      .select('id, name, started_on, counter_chapter_id, partner_joined_at, former_partner_id')
      .eq('id', coupleId)
      .maybeSingle(),
    supabase.from('couple_members').select('user_id').eq('couple_id', coupleId),
    supabase
      .from('couple_invites')
      .select('id, email, expires_at')
      .eq('couple_id', coupleId)
      .is('accepted_at', null)
      .is('revoked_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (couple.error || members.error || invite.error) {
    return { profile: profile.data ?? null, couple: undefined };
  }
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
    couple: {
      id: couple.data.id,
      name: couple.data.name,
      startedOn: couple.data.started_on,
      counterChapterId: couple.data.counter_chapter_id,
      partnerJoinedAt: couple.data.partner_joined_at,
      // Only whether it is set; the id itself is never shown.
      hasFormerPartner: couple.data.former_partner_id !== null,
      members: ordered,
      pendingInvite: invite.data
        ? { id: invite.data.id, email: invite.data.email, expiresAt: invite.data.expires_at }
        : null,
    },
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
    const { data } = client.auth.onAuthStateChange((authEvent, session) => {
      // A code kept from an invite link belongs to the person who opened it.
      if (authEvent === 'SIGNED_OUT') clearPendingCode();
      const event = ++latest;
      // Deferred: calling Supabase inside this callback can deadlock the auth client.
      setTimeout(() => {
        void (async () => {
          const loaded = session ? await load(session.user.id) : { profile: null, couple: null };
          if (!active || event !== latest) return;
          applyAccountLanguage(loaded.profile?.locale);
          setState({ session, ...loaded });
        })();
      }, 0);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = state?.session?.user.id;
  const refresh = useCallback(async () => {
    if (!userId) return;
    const loaded = await load(userId);
    // A failed reload keeps what is on screen instead of showing the error page.
    setState((current) =>
      current?.session?.user.id === userId
        ? {
            ...current,
            profile: loaded.profile ?? current.profile,
            couple: loaded.couple === undefined ? current.couple : loaded.couple,
          }
        : current,
    );
  }, [userId]);

  return (
    <AuthContext.Provider value={state ? { ...state, refresh } : null}>
      {children}
    </AuthContext.Provider>
  );
}

/** The auth state, or null while it is still being read. */
export function useAuth(): AuthValue | null {
  return useContext(AuthContext);
}
