# web-first-access Specification

## Purpose

Lets a person start using the web app on their own: first-access step, creating or joining
the couple's space, invite links and inviting the partner, with the rules of `user-auth`,
`couple-space` and `couple-invite`.

## Requirements

### Requirement: First-access step

A signed-in person whose profile has no name or no style SHALL see the first-access step
before any other screen: their name (pre-filled when known, for example from Google) and
their style (male, female or other), both required. Saving SHALL store both and move on;
the palette SHALL follow the chosen style at once.

#### Scenario: New Google account
- **GIVEN** a person who signed in with Google for the first time
- **WHEN** the web app opens
- **THEN** the first-access step shows their Google name filled in and no style chosen

#### Scenario: Style required
- **GIVEN** the first-access step with a name and no style
- **WHEN** the person saves
- **THEN** nothing is saved and the step asks them to choose a style

#### Scenario: Completed step
- **GIVEN** a person who saves "Ana" and "female"
- **WHEN** the step closes
- **THEN** the rose palette applies and onboarding opens (or the Home, if they have a couple)

### Requirement: Onboarding without a couple

A signed-in person with a name and style and no couple SHALL see onboarding with "Create
our space" and "Join with a code", plus the language choice and sign-out. Creating SHALL ask
the space's name and its "Together since" date, which starts empty and is required, and
whether that date also starts a stage: "No", chosen by default, or one of the couple
stages. A first chapter SHALL be created only when the person chooses a stage, with that
kind on that date. The name field suggests "Romeo & Juliet" (pt-BR "Romeu & Julieta", es
"Romeo & Julieta") as its example. Joining SHALL ask for the invite code. On success the
Home opens.

#### Scenario: Create a space
- **GIVEN** a person without a couple
- **WHEN** they create "Ana & Bia" together since 2021-03-10 and say that date starts the
  "engaged" stage
- **THEN** the Home opens for the new space, and the Story has an "engaged" chapter from
  2021-03-10

#### Scenario: Create a space without a chapter
- **GIVEN** a person without a couple
- **WHEN** they create "Ana & Bia" together since 2021-03-10 and leave "No" chosen
- **THEN** the Home opens for the new space and the Story has no chapters

#### Scenario: Date not chosen
- **GIVEN** the Create page with a name and no "Together since" date
- **WHEN** the person presses Enter in the name field or taps "Create our space"
- **THEN** no space is created and the date field asks them to choose a date

#### Scenario: Join with a code
- **GIVEN** a valid invite code for a couple with one member
- **WHEN** a person without a couple enters it
- **THEN** they become the second member and the Home shows both names

#### Scenario: Unusable code
- **GIVEN** an expired, cancelled or mistyped code
- **WHEN** the person tries to join
- **THEN** they stay on "Join" and see the app's "invalid invite" message

#### Scenario: Restore a deleted space
- **GIVEN** a person who deleted their space less than 24 hours ago
- **WHEN** onboarding opens
- **THEN** a card offers to restore it, and restoring opens its Home with its story

### Requirement: Invite link

Opening `/invite/:code` SHALL keep the code in this browser and lead through sign-in and the
first-access step to "Join" with the code filled in. A person who already has a couple SHALL
go to their Home and the code SHALL be discarded. The kept code SHALL be cleared after a
join attempt and on sign-out.

#### Scenario: Link before sign-in
- **GIVEN** a signed-out person who opens an invite link
- **WHEN** they sign in and complete the first-access step
- **THEN** "Join" opens with the code filled in

#### Scenario: Link while in a couple
- **GIVEN** a member of a couple
- **WHEN** they open an invite link
- **THEN** their Home opens and nothing is joined

### Requirement: Inviting the partner

While the space has no partner, the Home and Settings SHALL show the invite panel: create a
code (shown once, with its link and expiry), share it (or copy it where sharing is not
available), send it by e-mail, see the pending invite without its code, create a new one
that replaces it, and cancel it. When a partner left, the panel SHALL say the invite is only
for that person. Errors SHALL show in the member's language.

#### Scenario: Create and share a code
- **GIVEN** a member alone in their space
- **WHEN** they create an invite
- **THEN** the code, its link and its expiry show once, with a share or copy button

#### Scenario: Invite by e-mail
- **GIVEN** a member alone in their space
- **WHEN** they send an invite to bia@example.com
- **THEN** the panel says it was sent, and Bia gets an e-mail in the member's language
  with a link to this web app

#### Scenario: Pending invite after reload
- **GIVEN** a member who created an invite earlier
- **WHEN** they open Settings again
- **THEN** the panel shows the pending invite and its expiry, not its code

#### Scenario: Partner joined
- **GIVEN** a couple with two members
- **WHEN** a member opens the Home or Settings
- **THEN** no invite panel shows

### Requirement: Only the right person acts

Every step SHALL run under the person's session through the existing RPCs and function. A
person SHALL NOT create a second space, join a full space, or invite into a space they are
not a member of.

#### Scenario: Join a full couple
- **GIVEN** a couple with two members and a leftover code
- **WHEN** a third person enters it
- **THEN** they are refused with the app's message and nothing changes

#### Scenario: Invite for another couple
- **GIVEN** a signed-in member of another couple
- **WHEN** they ask `create_invite` or `send-invite` for this couple
- **THEN** the request is refused and no invite is made
