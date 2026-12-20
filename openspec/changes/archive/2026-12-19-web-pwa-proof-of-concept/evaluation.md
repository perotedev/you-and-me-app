# Evaluation

Date: 2026-12-19. Site: the Cloudflare Pages preview, build `6ed059e`.

## Result

The couple tested the preview on their phones and reported that everything worked. They
approved moving the app fully to the web.

| Question | Answer |
| --- | --- |
| Install on Android and iPhone | OK (reported by the user) |
| Sign-in with an e-mail code | OK (reported by the user) |
| Google sign-in inside the installed app | OK (reported by the user) |
| Push arriving with the app closed | OK (reported by the user) |
| Photo date and location kept | OK (reported by the user) |
| Gallery, photo viewer (info, share) and Settings | OK (reported by the user) |
| The new look | Approved |

The user reported the results as a whole ("tested and it's OK"), not item by item per
phone.

## Feedback from the test

- The full photo in the viewer stayed blurred, with a pulsing circle in the middle, until
  it was tapped. Fixed: the full photo now shows as soon as it loads (also from the cache),
  over a sharp thumbnail, with a small spinner while it loads.
- The "Now" badge on the current chapter was too faint. Fixed: accent background with white
  text.
- The "preview" notes on the Story and the gallery are no longer wanted. Removed.
- Missing compared with the app, for the migration: adding and editing chapters,
  milestones and moments; photo upload; profile photo; search and filters; invites and
  the rest of the couple and account settings.

## Decision

Migrate the app to the web. The migration is planned as new changes (see the proposal's
"Why"), and this change is archived.
