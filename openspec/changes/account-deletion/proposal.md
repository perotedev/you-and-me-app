# Proposal

## Why

A person cannot delete their own account today. They can only sign out. The app keeps their
profile, photo and, when they are the last member, a whole couple space with its photos.
Both app stores require in-app account deletion before release. Earlier changes recorded it
as a follow-up (`auth-google-and-email`, `couple-space-and-invite`, `profile-editing`). The
space purge from `couple-space-deletion-grace` now exists, so deletion can reuse it.

This is an interstitial change on the roadmap. It runs after `couple-space-deletion-grace`
and before change 6 (`google-drive-storage`).

## What Changes

- Settings gets **"Delete account"** in the account section, below "Sign out".
- A modal explains what will be deleted. The delete button unlocks only after the person
  types a confirmation word in the active language: `DELETE` (en), `EXCLUIR` (pt-BR) or
  `ELIMINAR` (es). Case and surrounding spaces are ignored.
- Deleting the account removes, right away and with no grace period:
  - the person's sign-in account and profile;
  - their profile photo files;
  - their couple space and everything in it, when they are its last member, with no
    24-hour window, because nobody could restore it;
  - any space they deleted earlier that is still in its 24-hour window.
- When the partner is still in the space, the space stays with the partner, with all
  moments, photos, chapters and milestones, as when a partner leaves today. Items the
  deleted person created stay, with no author.
- After deletion the app signs out on that device and shows the sign-in screen with a
  message that the account was deleted. Signing in again later with the same e-mail or
  Google account creates a new, empty account.

Out of scope:
- a grace period to undo the account deletion;
- signing out other devices right away (their session stops working at the next refresh);
- exporting data before deletion;
- Google Drive files (change 6 decides what happens to them);
- letting a remaining partner invite someone new: the reinvite rule still allows only the
  former partner, and a deleted account never comes back (see Follow-ups in design).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `user-auth`: new requirement for deleting one's own account.
- `app-settings`: the account section of "Settings order" gains "Delete account".

## Impact

- **Database:**
  - a service-only `prepare_account_deletion(user_id)` that takes the person out of their
    couple (same rules as leaving) and lists the spaces to purge now;
  - `purge_couple` can skip the 24-hour wait for those spaces;
  - pgTAP tests.
- **Edge Function:** a new `delete-account` function:
  - verifies the caller's JWT and validates input with Zod;
  - with the service role, removes the spaces' files and the avatar files, purges the
    spaces and deletes the auth user;
  - never logs ids, names, tokens or URLs.
- **App:** a Settings entry, the confirmation modal, the signed-out message, and new
  translation keys in en, pt-BR and es.
- **RLS:** no policy changes. The new SQL function is not callable by `anon` or
  `authenticated`. The function only acts on the caller's own account.
- **Cost:** none. It is one function call per deletion and frees storage.
- **Privacy:** improves. A person can remove their data themselves, and nothing of theirs is
  kept except authorless items in a space a partner still uses.
- **Dependencies:** none new.
