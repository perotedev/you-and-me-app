## MODIFIED Requirements

### Requirement: Invite link before sign-in
Opening an invite link SHALL keep the invite code in that browser through sign-in and the first-access step, and then open "Join" with the code filled in. A person who already belongs to a couple SHALL go to their Home, and the code SHALL be discarded. The kept code SHALL be cleared after a join attempt and on sign-out.

#### Scenario: Link opened while signed out
- **GIVEN** Bia is signed out and opens the invite link
- **WHEN** she signs in and completes the first-access step
- **THEN** "Join" opens with the invite code filled in, without typing it

#### Scenario: Link while in a couple
- **GIVEN** a member of a couple
- **WHEN** they open an invite link
- **THEN** their Home opens and nothing is joined

## ADDED Requirements

### Requirement: Invite panel

While the space has no partner and can still invite one, the Home and Settings SHALL show
the invite panel. In it a member SHALL be able to:
- create a code, shown once with its link and expiry;
- share it, or copy it where sharing is not available;
- send it by e-mail;
- see the pending invite without its code;
- create a new one that replaces it;
- cancel it.

When a partner left, the panel SHALL say the invite is only for that person. Errors SHALL
show in the member's language.

#### Scenario: Create and share a code
- **GIVEN** a member alone in their space
- **WHEN** they create an invite
- **THEN** the code, its link and its expiry show once, with a share or copy button

#### Scenario: Invite by e-mail from the panel
- **GIVEN** a member alone in their space
- **WHEN** they send an invite to bia@example.com
- **THEN** the panel says it was sent, and Bia gets an e-mail in the member's language
  with a link to the app

#### Scenario: Pending invite after reload
- **GIVEN** a member who created an invite earlier
- **WHEN** they open Settings again
- **THEN** the panel shows the pending invite and its expiry, not its code

#### Scenario: Partner joined
- **GIVEN** a couple with two members
- **WHEN** a member opens the Home or Settings
- **THEN** no invite panel shows

#### Scenario: Invite for another couple
- **GIVEN** a signed-in member of another couple
- **WHEN** they ask the server to create or send an invite for this couple
- **THEN** the request is refused and no invite is made
