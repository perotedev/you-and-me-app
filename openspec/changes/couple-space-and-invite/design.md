# Design: couple-space-and-invite

## Context

- `auth-google-and-email` left each account with a `profiles` row (owner-only RLS) and an
  `AuthProvider` that publishes session and profile together, driving `Stack.Protected`
  guards with explicit `redirectTo`: `(auth)` → `complete-profile` → `(app)`.
- Supabase grants every privilege, TRUNCATE included, to `anon` and `authenticated` on new
  tables; the profiles migration showed the pattern: `revoke all`, then explicit grants.
- `supabase/functions` is empty: `send-invite` is the project's first Edge Function.
  The Resend account already serves Auth e-mails over SMTP from `noreply@perotedev.com`.
- E-mail apps do not turn `exp://` or `youandme://` into links, and Expo Go cannot receive
  some redirects on Android (found in change 2). Codes are the dependable path on phones.
- Phone tests run against the cloud project; web and database tests against the local
  stack, where e-mail lands in Mailpit.

## Goals / Non-Goals

**Goals:**
- Couple tables whose every read is limited to members, and whose every write goes
  through a function that keeps the invariants (one couple per person, two members per
  couple, one partner ever, single-use invites).
- Invite by code, link, e-mail and share sheet, with guessing and e-mail-abuse limits.
- Couple state in the auth state, so guards and screens never see a half-loaded user.

**Non-Goals:**
- Hosted invite page, invite links opening the app from e-mail on phones (Follow-up).
- Realtime updates, push notifications, roles.

## Data Model

```sql
-- One row per couple.
create table public.couples (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 1 and 80),
  started_on        date not null,
  created_by        uuid references auth.users (id) on delete set null,
  partner_joined_at timestamptz,          -- set when the second member joins; never cleared
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id),
  unique (user_id)                        -- one couple per person
);

create table public.couple_invites (
  id          uuid primary key default gen_random_uuid(),
  couple_id   uuid not null references public.couples (id) on delete cascade,
  code_hash   bytea not null unique,      -- sha256 of the normalized code; code never stored
  email       text,                       -- only while pending; erased on accept/cancel/replace
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,       -- created_at + 7 days
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at  timestamptz
);
create index couple_invites_couple_created on public.couple_invites (couple_id, created_at);
-- At most one usable invite per couple (expiry is checked at accept time).
create unique index couple_invites_one_pending on public.couple_invites (couple_id)
  where accepted_at is null and revoked_at is null;

-- Failed accept attempts, for the 10-per-hour limit. Old rows are pruned on insert.
create table public.invite_attempts (
  user_id      uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index invite_attempts_user_time on public.invite_attempts (user_id, attempted_at);
```

**Helper (security definer, stable, `search_path = ''`):**
`public.is_couple_member(target uuid) returns boolean` — true when `auth.uid()` is a member
of `target`. Policies call it instead of querying `couple_members` directly, which would
recurse through that table's own policy.

**RLS and grants** (all four tables: RLS on, `revoke all from anon, authenticated`):

| Table             | `authenticated` grant                         | Policy                                   |
| ----------------- | --------------------------------------------- | ---------------------------------------- |
| `couples`         | `select`                                      | `using (is_couple_member(id))`           |
| `couple_members`  | `select`                                      | `using (is_couple_member(couple_id))`    |
| `couple_invites`  | `select (id, couple_id, email, created_at, expires_at, accepted_at, revoked_at)` — not `code_hash` | `using (is_couple_member(couple_id))` |
| `invite_attempts` | none                                          | none (only the functions touch it)       |
| `profiles` (new)  | unchanged                                     | `profiles_select_partner`: `using (exists (select 1 from couple_members a join couple_members b using (couple_id) where a.user_id = (select auth.uid()) and b.user_id = profiles.id))` |

No insert, update or delete grants: every write is one of these functions,
`security definer`, `search_path = ''`, executable by `authenticated` only, each taking a
row lock on the couple (`select … for update`) so concurrent calls cannot break the
invariants. Errors are raised with fixed codes the app maps to translation keys.

| Function | Does | Refuses with |
| --- | --- | --- |
| `create_couple(name, started_on)` → couple id | creates the couple and the first membership | `already_in_couple`, `invalid_name`, `future_date` |
| `update_couple(couple_id, name, started_on)` | edits name and date | `not_member`, `invalid_name`, `future_date` |
| `create_invite(couple_id, email default null)` → `(code, invite_id, expires_at)` | revokes the pending invite, generates the code, stores its hash | `not_member`, `partner_already`, `invite_limit` |
| `cancel_invite(couple_id)` | revokes the pending invite, erases its e-mail | `not_member` |
| `accept_invite(code)` → couple id | normalizes the code, checks the attempt limit, validates the invite, adds the member, sets `partner_joined_at`, marks the invite used and erases its e-mail | `too_many_attempts`, `invalid_invite`, `already_in_couple` |
| `leave_couple(couple_id)` | removes the caller; if no member remains, deletes the couple (invites cascade) | `not_member` |

- **Code:** 8 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (31 symbols, no 0/O/1/I/L),
  from `extensions.gen_random_bytes`; about 8.5 × 10¹¹ combinations. Stored as
  `extensions.digest(code, 'sha256')`. Normalization (upper-case, drop spaces and `-`) is
  the same in SQL and in the shared Zod schema.
- **Attempts:** a failed `accept_invite` inserts a row; 10 rows in the last hour refuse
  further attempts. Rows older than a day are deleted on insert. A refused attempt for
  `already_in_couple` is not counted (it is not guessing).
- **Invite limit:** more than 10 invites created by a couple in 24 hours → `invite_limit`
  (counted from `couple_invites.created_at`).
- **`set_updated_at`** (from change 2) is reused on `couples`.

## Decisions

1. **All writes through security-definer functions, reads through RLS.** The rules span
   several rows and tables (one couple per person, two members, one partner ever,
   replacing the pending invite) and must hold under concurrent calls; policies on
   direct inserts cannot express them safely. *Alternative:* direct writes with
   policies plus triggers. Rejected: harder to reason about and to test, and a member
   could still delete membership rows.

2. **"One partner ever" via `partner_joined_at`.** After a partner leaves, the remaining
   member keeps the space but `create_invite` refuses `partner_already`, so no new person
   sees what the couple kept. The person who left can create or join another couple.

3. **Last member leaving deletes the couple** (`on delete cascade` to members and invites).
   Later changes that add couple data must cascade from `couples` or clean up storage
   (recorded in the proposal's Out of Scope).

4. **Couple state lives in `AuthProvider`.** Its published state becomes
   `{ session, profile, couple }`, loaded together, where `couple` is
   `{ id, name, startedOn, partnerJoinedAt, members: Profile[], pendingInvite }`.
   `refreshCouple()` reloads it after create, accept, edit, invite and leave, and when the
   app returns to the foreground (so the inviter sees the partner join). Guards:
   - `(auth)`: signed out
   - `complete-profile`: signed in, no name
   - `onboarding`: signed in, name, no couple — `index` (create or join), `create`, `join`;
     a plain folder (`/onboarding/...`), not a `(group)`, because a group's `index` would
     clash with the `/` of `(app)`
   - `(app)`: signed in, name, couple
   - unguarded: `settings`, `auth/callback`, `invite/[code]`

5. **Invite link and pending code.** The link is `Linking.createURL('invite/' + code)`
   computed by the app (web: `http://localhost:8081/invite/K7QM3XRP` in development; a
   build: `youandme://invite/…`). The `invite/[code]` route saves the code to AsyncStorage
   (`invite.pendingCode`) and replaces to `/`; the guards then lead through sign-in and the
   name step, and the `join` screen opens pre-filled from that key, which is cleared on
   success, on refusal and on sign-out. A signed-in member opening a link sees
   `already_in_couple`.

6. **E-mail through `send-invite` Edge Function; share through React Native `Share`.**
   - Share: the app calls `create_invite` (RPC, no e-mail) and opens `Share.share` with the
     translated message (`invite.share.message`) containing code and link. On web
     `Share.share` uses the browser's share options where they exist; where they do not, the
     share button is hidden and the code and link stay on screen to copy.
   - E-mail: the app calls `send-invite` with `{ coupleId, email, linkBase, locale }`,
     where `linkBase` is the link without the code (`Linking.createURL('invite/')`); the
     function appends the code it creates.
     The function verifies the JWT (`auth.getUser()`), validates input with the shared Zod
     schema, calls `create_invite` **as the user** (a client built with the caller's
     `Authorization` header, so RLS and the function checks apply), renders the e-mail from
     the shared catalogs (`email.invite.*`) in `locale`, and sends it with the Resend HTTP
     API. It returns the code and expiry so the app shows them too. It never logs the code,
     the link or the address.
   - The link base comes from the app (it knows its scheme); the function only accepts
     link bases whose origin is in `INVITE_LINK_ORIGINS` (env: `http://localhost:8081`,
     `youandme://`, `exp://`), so it cannot be used to send arbitrary URLs.
   - Local delivery: when `MAILPIT_URL` is set (local `supabase/functions/.env`), the
     function posts to Mailpit's send API instead of Resend, so tests never send real
     e-mail. Cloud: `RESEND_API_KEY` and `INVITE_FROM` (`You & Me <noreply@perotedev.com>`)
     as Supabase secrets.

7. **Shared code for the function.** Zod schemas (`inviteCodeSchema`, `coupleDetailsSchema`,
   `sendInviteSchema`) and the e-mail strings live in `packages/shared`; the function
   imports them with relative paths and `npm:zod`, `npm:@supabase/supabase-js`. If
   `supabase functions deploy` cannot bundle files outside `supabase/functions`, task 3.1
   copies them to `supabase/functions/_shared/` with a Vitest check that the copy matches.

8. **Start date picker:** `@react-native-community/datetimepicker` (runs in Expo Go) on
   iOS and Android, a native `<input type="date">` on web, both with `maximumDate` today.
   Dates are `YYYY-MM-DD` strings end to end (no time zone), shown with `formatDate`.

9. **Days together** = whole days from `started_on` to today in the device's local date,
   shown with an i18next plural (`home.daysTogether_one/_other`).

10. **App errors.** A `coupleErrorKey(code)` in `shared` maps the function error codes to
    `couple.errors.*` keys with a generic fallback, like `authErrorKey`.

## Risks / Trade-offs

- **Guessing codes** → 31⁸ space, 10 failures per hour per account, 7-day expiry, single
  use. A determined attacker with many accounts could still try; acceptable for a pilot,
  and accounts themselves are rate-limited by Supabase Auth.
- **E-mail abuse** → only members of a partnerless couple can send, 10 per day per
  couple, fixed template, link origins allow-listed.
- **Link in e-mail does not open the app on phones** → the e-mail puts the code first and
  says to type it in the app; the link is a convenience on web.
- **Edge runtime cannot reach Mailpit locally** → task 3.2 verifies; fallback is a dry run
  that returns the rendered e-mail to the caller only when `INVITE_DRY_RUN=1` locally.
- **Deleting a couple when the last member leaves** is irreversible → explicit
  confirmation copy; nothing else exists in the couple yet.
- **Foreground refresh instead of realtime** → the inviter may see the partner a moment
  late; simple and free.

## Migration Plan

1. `supabase/migrations/<timestamp>_couples.sql` (idempotent): tables, indexes, RLS,
   grants, helper, functions, the partner policy on `profiles`.
2. Local: `pnpm supabase db reset`, `pnpm supabase test db`, `pnpm db:types`.
3. Cloud: `pnpm supabase db push --remote`; the user sets the function secrets and deploys
   `send-invite` (`pnpm supabase functions deploy send-invite`).
4. Rollback: drop the functions, the partner policy and the four tables; no existing data
   depends on them.

## Open Questions

- Resolved in task 3.1: whether `supabase functions deploy` bundles imports from
  `packages/shared` (decision 7). The functions use copies in `supabase/functions/_shared`
  (`couple-schemas.ts` and `invite-email.json`), the layout Supabase documents, written by
  `pnpm functions:shared`; a Vitest check in `shared` fails when the copies are stale. The
  request also carries an optional `timeZone` so the e-mail shows the expiry date in the
  inviter's time zone, and a failed delivery returns `email_failed` with the code so the app
  can still show and share it.
