# Design

## Context

- `public.moments` (migration `20261214090000_moments_and_media.sql`) has RLS with select,
  insert and delete policies by `is_couple_member(couple_id)`. `authenticated` has
  `select, delete` on the table and `insert` on seven columns; there is no update grant
  ("editing a moment comes in a later change").
- The `moments_before_write` trigger already runs `before insert or update`: it trims text,
  turns empty place and description into null, and raises `invalid_title`,
  `invalid_place`, `invalid_description`, `future_date` and `invalid_period`. It sets
  `created_by` only on insert. `moments_set_updated_at` maintains `updated_at` on update.
- The app's new-moment screen (`app/(app)/moments/new.tsx`) holds the form state and
  validation with `momentSchema` from `packages/shared`, maps errors with
  `momentFormErrorKey`/`momentErrorKey`, and also handles photos. The moment screen is
  `app/(app)/moments/[id].tsx`.
- Under RLS, an update that matches no permitted row changes nothing and raises no error.

## Goals / Non-Goals

**Goals:**
- Members update the six editable fields directly through PostgREST, with the database as
  the only authority (column grants + RLS + the existing trigger).
- One form component for creating and editing, so both keep the same rules and look.

**Non-Goals:**
- Optimistic locking or conflict detection between partners (last save wins, as the spec
  says).
- Editing photos from the edit screen.

## Decisions

1. **Migration `<timestamp>_moment_editing.sql` (idempotent).**
   ```sql
   grant update (title, happened_on, ended_on, place, description, language)
     on public.moments to authenticated;

   drop policy if exists moments_update_member on public.moments;
   create policy moments_update_member on public.moments
     for update to authenticated
     using (public.is_couple_member(couple_id))
     with check (public.is_couple_member(couple_id));
   ```
   `couple_id`, `created_by`, `created_at` and `id` get no update grant, so changing them is
   refused with a permission error before RLS runs; `with check` is a second guard.
   `updated_at` is set by the trigger. No new columns, indexes or functions.
   Alternative: an RPC `update_moment(...)` (security definer). Rejected: column grants
   plus RLS are enough and match how moments are inserted.

   Data model after this change (only the grant and the policy change):

   | Table | Grants to `authenticated` | Policies |
   |---|---|---|
   | `moments` | select, delete; insert (7 columns); **update (title, happened_on, ended_on, place, description, language)** | select, insert, delete, **update** by `is_couple_member(couple_id)` |

2. **The trigger already covers update.** The future-date rule applies on edit too, so a
   moment cannot be moved to the future; editing other fields of a past moment is
   unaffected. No trigger change.

3. **pgTAP `moment_editing.test.sql`.** Member and partner can update each field; trim and
   empty-to-null on update; each error code on update; `updated_at` advances and
   `created_by`/`created_at` stay; updating `couple_id` or `created_by` raises
   `insufficient_privilege` (42501); an outsider, a former partner and anon update zero
   rows; a period cleared by setting `ended_on` to null.

4. **App data: `updateMoment(id, values)`** in `apps/app/src/moments/data.ts`:
   `update({...}).eq('id', id).select('id').maybeSingle()`. An error maps through
   `momentErrorKey`; no row returned means the moment is gone or not the caller's, shown as
   `moments.notFound`.

5. **Shared `MomentForm`** in `apps/app/src/moments/MomentForm.tsx`: a `useMomentForm(initial)`
   hook (field state, `momentSchema` validation, field errors; `validate()` returns the
   values or null) and a `MomentFields` component (title, date, period toggle with end
   date, place, description, language picker; `locked` makes them read-only). Each screen
   keeps its own buttons: `new.tsx` keeps its photos, save, retry and post-save lock
   unchanged; the edit screen adds "Save changes" and "Cancel". (Implemented as a hook
   plus fields rather than one component with `onSubmit` and a `children` slot, because
   the new-moment screen's buttons change after the moment is saved.)

6. **Route `app/(app)/moments/[id]/edit.tsx`.** The moment screen moves from `[id].tsx` to
   `[id]/index.tsx` (same URL `/moments/<id>`), and an `EDIT_MOMENT = '/moments/[id]/edit'`
   route constant joins `navigation.ts`. "Edit" sits on the moment screen next to "Delete
   moment". The edit screen loads the moment with `fetchMoment`, shows the form prefilled
   (the period toggle on when `endedOn` is set), saves, and goes back to the moment screen,
   which reloads on focus. A separate screen (not a dialog) because the form is long and
   includes a multi-line description; this keeps it consistent with the new-moment screen.

7. **Translations** (en, pt-BR, es): `moments.detail.edit`, `moments.form.editTitle`
   ("Edit moment"), `moments.form.saveChanges`. Errors reuse `moments.errors.*`.

## Risks / Trade-offs

- [Both partners edit the same moment at once] → last save wins, accepted by the spec; the
  moment screen reloads on focus so each sees the saved state.
- [Moving `[id].tsx` to `[id]/index.tsx` breaks typed routes until regenerated] → typed
  routes regenerate while the Expo dev server runs; the URL stays the same, so links and
  `MOMENT` keep working.
- [Refactoring the new-moment screen into `MomentForm` could change its behaviour] → its
  web checks from change 5 (validation, period, photos, retry) are repeated in the tasks.

## Migration Plan

1. Apply the migration locally, run `pnpm supabase test db`, regenerate types (no type
   change expected beyond the update input).
2. With the user: `pnpm supabase db push --remote`, then read-only checks of the grant and
   policy in the cloud.
3. Rollback: `revoke update on public.moments from authenticated` and drop
   `moments_update_member`; the app's "Edit" then fails with a permission error and can be
   reverted with it.
