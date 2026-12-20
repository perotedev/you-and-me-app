# Proposal: web-leave-couple

## Why

Leaving the couple is the last couple/account action that exists only in the Expo app,
which is being retired; the web Settings still lists it under "Coming soon to the web".
While checking it, one gap showed up: a member who leaves keeps their own Google Drive
connected to the space. Since each partner can now connect a Drive, the partner who stays
would keep sending new photos to the former partner's personal Drive, and the person who
left can no longer disconnect it, because they are not a member anymore.

Roadmap: step 4 of the web migration (couple/account). Storage and Drive settings, space
details and account deletion are already on the web; this finishes the step.

## What Changes

- Web Settings, "Our space": a "Leave the couple" action with a confirmation. With a
  partner, it says the partner keeps the space and can invite the person back; as the last
  member, it says the space and everything in it are deleted, restorable for 24 hours. When
  the member has their own Drive connected, it also says the Drive is disconnected and the
  photos already in it stay there. After leaving, the browser returns to onboarding
  (create, join or restore a space).
- **Leaving disconnects the leaver's own Drive** (decided by the user): the database
  `leave_couple` marks the leaver's connections disconnected and forgets their tokens, for
  every client; the web first calls the existing Drive disconnect so the access is also
  revoked at Google. Photos already in that Drive stay there; the couple sees their
  thumbnails with the disconnected notice, as for any disconnected Drive.
- The pt-BR/en/es leave text no longer says the person can never come back: the partner
  can invite them back (as the `couple-space` spec already allows).
- "Coming soon to the web" lists only reminders on the device.

Out of scope:
- Reminders on the device (step 5, celebrations), retiring the Expo app (step 6).
- Moving photos out of the leaver's Drive, or any change to restoring a space or to
  account deletion (which already disconnects the person's Drives).
- Removing a partner from the space (not a feature today).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `couple-storage`: "Disconnecting the Drive" — the connection also ends when its person
  leaves the couple.
- `web-preview`: "Settings" — Settings lets the member leave the couple, and "Coming soon
  to the web" lists only reminders on the device.

## Impact

- **Database:** a migration replacing `leave_couple_as` (used by `leave_couple` and by
  account deletion) so it disconnects the leaver's connections in that couple and forgets
  their tokens. No table, column, index or policy change. pgTAP test for the new behavior
  plus the existing leave/reinvite/deletion tests. Needs a cloud push.
- **RLS:** unchanged; `leave_couple` stays `security definer` with its member check, and
  `drive_connections` policies are unchanged (a former member already reads none).
- **Edge Functions:** none changed; the web reuses `drive-connect` `disconnect`.
- **Web:** Settings "Our space" section, texts in en, pt-BR and es.
- **Cost:** none. **Privacy:** better — a person who leaves no longer receives the
  couple's new photos in their own Drive, and the app keeps no token for them.
- **Dependencies:** none. **OAuth scope:** unchanged.
