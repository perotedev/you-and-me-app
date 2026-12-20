import {
  coupleErrorKey,
  type AppLocale,
  type CoupleDetailsInput,
  type CoupleErrorKey,
  type CoupleStage,
} from 'shared';

import { supabase } from '@/lib/supabase';

/**
 * The couple's onboarding and invite calls, the same as the Expo app
 * (`apps/app/src/couple/actions.ts`). Errors come back as translation keys.
 */

/** Result of an action: an error key to show, or the data. */
export type ActionResult<T = null> = { error: CoupleErrorKey } | { error: null; data: T };

/** A newly created invite; its code is shown this once. */
export interface CreatedInvite {
  code: string;
  expiresAt: string;
  /** Set when the invite went out by e-mail. */
  email: string | null;
}

/** A space the caller deleted less than 24 hours ago, which they may restore. */
export interface DeletedCouple {
  id: string;
  name: string;
  restoreUntil: string;
}

const GENERIC: { error: CoupleErrorKey } = { error: 'couple.errors.generic' };
const INVITE_PATH = '/invite/';

/** Database errors carry their code as the message (see the couples migration). */
function fail(error: { message: string }): { error: CoupleErrorKey } {
  return { error: coupleErrorKey(error.message) };
}

/** The invite link without the code: this web app's `/invite/` page. */
export function inviteLinkBase(): string {
  return `${window.location.origin}${INVITE_PATH}`;
}

/** Creates the caller's space; its first chapter is the given relationship stage. */
export async function createCouple(
  details: CoupleDetailsInput,
  stage?: CoupleStage,
): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  // Without a stage the server creates no chapter.
  const { error } = await supabase.rpc('create_couple', {
    name: details.name,
    started_on: details.startedOn,
    ...(stage ? { stage } : {}),
  });
  return error ? fail(error) : { error: null, data: null };
}

/** Saves the space's name and "Together since" date; any member may. */
export async function updateCouple(
  coupleId: string,
  details: CoupleDetailsInput,
): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  const { error } = await supabase.rpc('update_couple', {
    couple_id: coupleId,
    name: details.name,
    started_on: details.startedOn,
  });
  return error ? fail(error) : { error: null, data: null };
}

/**
 * Leaves the couple: with a partner the space stays with them; as the last member it is
 * marked deleted (restorable for 24 hours). The server also disconnects the caller's own
 * Drive in that space.
 */
export async function leaveCouple(coupleId: string): Promise<ActionResult<'left' | 'deleted'>> {
  if (!supabase) return GENERIC;
  const { data, error } = await supabase.rpc('leave_couple', { couple_id: coupleId });
  if (error) return fail(error);
  return { error: null, data: data === 'deleted' ? 'deleted' : 'left' };
}

/** Sets what the Home counter counts from: a chapter of the couple, or null for "Together since". */
export async function setCounterStart(
  coupleId: string,
  chapterId: string | null,
): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  const { error } = await supabase.rpc('set_counter_start', {
    couple_id: coupleId,
    ...(chapterId ? { chapter_id: chapterId } : {}),
  });
  return error ? fail(error) : { error: null, data: null };
}

/** The caller's restorable space, or null; errors count as none (the card is optional). */
export async function fetchDeletedCouple(): Promise<DeletedCouple | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('my_deleted_couple');
  const row = error ? undefined : data[0];
  return row ? { id: row.id, name: row.name, restoreUntil: row.restore_until } : null;
}

/** Restores a deleted space and makes the caller its member again. */
export async function restoreCouple(coupleId: string): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  const { error } = await supabase.rpc('restore_couple', { couple_id: coupleId });
  return error ? fail(error) : { error: null, data: null };
}

/** Joins with a code; an unusable invite comes back as `invalidInvite`. */
export async function acceptInvite(code: string): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  const { data, error } = await supabase.rpc('accept_invite', { code });
  if (error) return fail(error);
  // Null (not an error) so the failed attempt is recorded: see accept_invite.
  return data ? { error: null, data: null } : { error: 'couple.errors.invalidInvite' };
}

/** Creates an invite to share; it replaces any pending one. */
export async function createInvite(coupleId: string): Promise<ActionResult<CreatedInvite>> {
  if (!supabase) return GENERIC;
  const { data, error } = await supabase.rpc('create_invite', { couple_id: coupleId });
  if (error) return fail(error);
  const row = data[0];
  if (!row) return GENERIC;
  return { error: null, data: { code: row.code, expiresAt: row.expires_at, email: null } };
}

/**
 * Creates an invite and e-mails it through the send-invite function. When the e-mail
 * cannot be sent the invite still exists, so its code comes back with the error.
 */
export async function sendInviteEmail(
  coupleId: string,
  email: string,
  locale: AppLocale,
): Promise<ActionResult<CreatedInvite> & { invite?: CreatedInvite }> {
  if (!supabase) return GENERIC;
  const { data, error } = await supabase.functions.invoke<{ code: string; expiresAt: string }>(
    'send-invite',
    {
      body: {
        coupleId,
        email,
        linkBase: inviteLinkBase(),
        locale,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    },
  );
  if (!error && data) {
    return { error: null, data: { code: data.code, expiresAt: data.expiresAt, email } };
  }
  // Error bodies are JSON: `{ error: code }`, plus the invite for `email_failed`.
  const context: unknown = (error as { context?: unknown } | null)?.context;
  if (context instanceof Response) {
    try {
      const body = (await context.json()) as { error?: string; code?: string; expiresAt?: string };
      const invite =
        body.code && body.expiresAt
          ? { code: body.code, expiresAt: body.expiresAt, email: null }
          : undefined;
      return { error: coupleErrorKey(body.error), invite };
    } catch {
      return GENERIC;
    }
  }
  return GENERIC;
}

export async function cancelInvite(coupleId: string): Promise<ActionResult> {
  if (!supabase) return GENERIC;
  const { error } = await supabase.rpc('cancel_invite', { couple_id: coupleId });
  return error ? fail(error) : { error: null, data: null };
}
