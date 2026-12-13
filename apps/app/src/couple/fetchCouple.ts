import type { Tables } from 'shared';

import { supabase } from '@/lib/supabase';

type Profile = Tables<'profiles'>;

/** The pending invite as members see it: never its code (see `couple-invite` spec). */
export interface PendingInvite {
  id: string;
  email: string | null;
  expiresAt: string;
}

export interface Couple {
  id: string;
  name: string;
  /** `YYYY-MM-DD`, no time zone. */
  startedOn: string;
  /** Set while a partner is in the space; cleared when they leave (see `reinvite-partner`). */
  partnerJoinedAt: string | null;
  /** True when a partner left and only they can be invited back. */
  hasFormerPartner: boolean;
  members: Profile[];
  pendingInvite: PendingInvite | null;
}

/**
 * Loads the couple the user belongs to. Returns null when they have none, and undefined
 * when it could not be loaded (network), so callers can keep what they already had.
 */
export async function fetchCouple(userId: string): Promise<Couple | null | undefined> {
  if (!supabase) return null;

  const membership = await supabase
    .from('couple_members')
    .select('couple_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (membership.error) return undefined;
  if (!membership.data) return null;
  const coupleId = membership.data.couple_id;

  const [couple, members, invite] = await Promise.all([
    supabase
      .from('couples')
      .select('id, name, started_on, partner_joined_at, former_partner_id')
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
  if (couple.error || members.error || invite.error) return undefined;
  // Left between the two reads: no couple any more.
  if (!couple.data) return null;

  const ids = members.data.map((member) => member.user_id);
  const profiles = await supabase.from('profiles').select('*').in('id', ids);
  if (profiles.error) return undefined;

  return {
    id: couple.data.id,
    name: couple.data.name,
    startedOn: couple.data.started_on,
    partnerJoinedAt: couple.data.partner_joined_at,
    // Only whether it is set; the id itself is never shown.
    hasFormerPartner: couple.data.former_partner_id !== null,
    members: profiles.data,
    pendingInvite: invite.data
      ? { id: invite.data.id, email: invite.data.email, expiresAt: invite.data.expires_at }
      : null,
  };
}

/** The other member, if there is one. */
export function partnerOf(couple: Couple, userId: string | undefined): Profile | null {
  return couple.members.find((member) => member.id !== userId) ?? null;
}

/**
 * A space with one member can invite while it has no partner: one that never had a partner,
 * or one whose partner left (then only that person can accept; see `couple-invite` spec).
 */
export function canInvite(couple: Couple): boolean {
  return couple.partnerJoinedAt === null && couple.members.length < 2;
}
