# couple-space Specification

## Purpose

Give the two partners one private, shared space that everything else in You & Me belongs
to: created once, joined by exactly one partner, visible only to its members, editable by
both, and left or deleted without exposing it to anyone else.

## Requirements

### Requirement: Onboarding into a couple
A signed-in person who has a name and belongs to no couple SHALL see onboarding with "Create our space" and "Join with a code", and MUST NOT reach the couple's screens until they belong to a couple. Creating a space SHALL ask for a couple name (1 to 80 characters after trimming), suggesting "Romeo & Juliet" (pt-BR "Romeu & Julieta", es "Romeo & Julieta") as its example, and a "Together since" date, which starts empty, is required and MUST NOT be in the future. It SHALL also ask whether that date starts a stage, with "No" chosen by default (see `couple-chapters`). The creator becomes its first member, and the Home opens.

#### Scenario: New person creates the space
- **GIVEN** a signed-in person with a name and no couple
- **WHEN** they open the app
- **THEN** they see onboarding, not the Home
- **AND WHEN** they create a space named "Ana & Bia" together since 2023-02-14 and say that
  date starts the "dating" stage
- **THEN** the space exists with that name and date, they are its only member, its story
  has a "dating" chapter starting on 2023-02-14, and the Home opens

#### Scenario: Space without a chapter
- **GIVEN** a person without a couple
- **WHEN** they create "Ana & Bia" together since 2021-03-10 and leave "No" chosen
- **THEN** the Home opens for the new space and its story has no chapters

#### Scenario: Date not chosen
- **GIVEN** the create form with a name and no "Together since" date
- **WHEN** the person presses Enter in the name field or chooses "Create our space"
- **THEN** no space is created and the date field asks them to choose a date

#### Scenario: Invalid couple details
- **GIVEN** the create-space form
- **WHEN** the name is empty, only spaces or longer than 80 characters, or the start date is later than today
- **THEN** the space is not created and the form says what to fix, in the app language

#### Scenario: Member skips onboarding
- **GIVEN** a person who already belongs to a couple
- **WHEN** they open the app
- **THEN** the Home opens directly

### Requirement: One couple per person, two members per couple
A person SHALL belong to at most one couple, and a couple SHALL have at most two members. Both members have the same rights. Any attempt that would break these limits MUST be refused without changing anything.

#### Scenario: Member tries to create a second space
- **GIVEN** a person who already belongs to a couple
- **WHEN** they try to create another space
- **THEN** the request is refused and they still belong only to their couple

#### Scenario: Third person tries to join
- **GIVEN** a couple that already has two members
- **WHEN** a third person tries to join it by any means
- **THEN** the request is refused and the couple still has the same two members

### Requirement: Member-only access
A couple, its member list and its invites SHALL be readable only by the couple's members. People who are not members, and callers who are not signed in, MUST NOT read, create, change or delete any of them. Clients MUST NOT change membership directly; it changes only through creating a space, accepting an invite and leaving.

#### Scenario: Member reads their couple
- **GIVEN** a member of a couple
- **WHEN** they request their couple and its members
- **THEN** they get the couple and both members

#### Scenario: Non-member reads another couple
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they request that couple, its members or its invites
- **THEN** nothing is returned

#### Scenario: Non-member changes another couple
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to rename it, change its date, add themselves as a member, remove a member or delete it
- **THEN** the request is refused and the couple is unchanged

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests or changes any couple, member or invite
- **THEN** nothing is returned and nothing changes

#### Scenario: Member edits membership directly
- **GIVEN** a member of a couple
- **WHEN** they try to insert, update or delete membership records directly instead of using the app's actions
- **THEN** the request is refused

### Requirement: Editing the couple
Either member SHALL be able to change the couple name and the relationship start date in Settings, with the same rules as at creation. The other member sees the change the next time the app loads the couple.

#### Scenario: Partner renames the couple
- **GIVEN** a couple with two members
- **WHEN** one member changes the name to "A & B" and the start date to 2022-12-01
- **THEN** both members see the new name and date

#### Scenario: Invalid edit
- **GIVEN** a member editing the couple
- **WHEN** the name is empty or longer than 80 characters, or the date is in the future
- **THEN** nothing changes and Settings says what to fix

### Requirement: Leaving the couple
Either member SHALL be able to leave the couple from Settings after confirming, losing access to it and everything in it at once and returning to onboarding. If the other member stays, the space stays with them and SHALL remember who left (the former partner): from then on it MUST accept only that person back. If the last member leaves, the space SHALL be marked as deleted and become unreachable, and the confirmation MUST say it can be restored for 24 hours and is then deleted forever.

#### Scenario: Partner leaves
- **GIVEN** a couple with Ana and Bia
- **WHEN** Bia leaves after confirming
- **THEN** Bia sees the onboarding step and can no longer read the couple, its members or its invites
- **AND** Ana still has the space, now without a partner, and can invite Bia back but no one else

#### Scenario: Former partner comes back
- **GIVEN** Bia left the couple she shared with Ana
- **WHEN** Ana invites her again and Bia accepts
- **THEN** Bia is a member again and sees the couple's story as it is now

#### Scenario: Last member leaves
- **GIVEN** a couple whose only member is Ana
- **WHEN** Ana leaves after confirming that the space can be restored for 24 hours and is then deleted forever
- **THEN** nobody can read the space or anything in it, its invites cannot be accepted, and Ana sees the onboarding step

#### Scenario: Leaving is cancelled
- **GIVEN** a member on the leave confirmation
- **WHEN** they cancel
- **THEN** nothing changes

#### Scenario: Non-member removes someone
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to make a member of that couple leave
- **THEN** the request is refused and the couple is unchanged

### Requirement: Restoring a deleted space
For 24 hours after a space is marked as deleted, the person who deleted it SHALL be able to restore it from onboarding, which shows the space's name and until when it can be restored. Restoring MUST bring back the space and everything in it unchanged and make that person its member again. Nobody else MAY restore it, and a person who already belongs to another couple MUST NOT restore it.

#### Scenario: Restored in time
- **GIVEN** Ana deleted "Ana & Bia" 3 hours ago
- **WHEN** she restores it from onboarding
- **THEN** she is a member again and sees its chapters, milestones, moments and photos as before

#### Scenario: Too late
- **GIVEN** Ana deleted a space 25 hours ago
- **WHEN** she opens onboarding
- **THEN** no restore option is shown and the space cannot be restored

#### Scenario: Someone else tries
- **GIVEN** a space deleted by Ana, whose former partner is Bia
- **WHEN** Bia or a person from another couple tries to restore it
- **THEN** the request is refused

#### Scenario: Already in another couple
- **GIVEN** Ana deleted a space and then created a new one
- **WHEN** she tries to restore the deleted space
- **THEN** the request is refused and both spaces stay as they are

### Requirement: Permanent deletion
A space marked as deleted for more than 24 hours SHALL be deleted permanently within the following hour: all its rows in the database and all its files in storage. After that nothing of it MUST remain or be recoverable through the app. A space that still has a member MUST NOT be deleted this way.

#### Scenario: Purged after 24 hours
- **GIVEN** a space with chapters, moments and photos, deleted 24 hours and 30 minutes ago
- **WHEN** the hourly deletion runs
- **THEN** its rows and its photo files no longer exist

#### Scenario: Space with a member is kept
- **GIVEN** a space whose partner left 3 days ago and whose other member stays
- **WHEN** the hourly deletion runs
- **THEN** the space and everything in it are unchanged

### Requirement: Together hero on the Home

The Home SHALL show the couple's hero:
- two round photos, one per member: the profile photo, else the member's initial when
  there is no photo or it cannot load, else an empty placeholder while the partner has not
  joined;
- both names joined by a heart in the member's palette color, or the space's name while
  the partner has not joined;
- how long the couple has been together as years, months and days, counted from the
  counter start, with a clock of the hours, minutes and seconds that keeps running.

Below the hero, the Home SHALL show the invite panel while the partner has not joined,
then the Today card of the couple's celebrations. Dates SHALL be shown in the member's
language, and while a photo loads, its place SHALL show a skeleton.

#### Scenario: Together counter
- **GIVEN** a couple together since 18 November 2025, counting from "Together since"
- **WHEN** a member opens the Home on 18 December 2026
- **THEN** the hero shows 1 year, 1 month and 0 days together, and the clock keeps counting

#### Scenario: Names and photos
- **GIVEN** Bruna, who has a profile photo, and Paulo, who has none
- **WHEN** Bruna opens the Home in the rose palette
- **THEN** it shows Bruna's photo and a "P" avatar, and "Bruna ♥ Paulo" with a rose heart

#### Scenario: Partner not joined yet
- **GIVEN** a couple whose partner has not joined
- **WHEN** the member opens the Home
- **THEN** it shows two photos, the second an empty placeholder, the couple's name, and the
  invite panel

#### Scenario: Next special date
- **GIVEN** a couple whose next celebration is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the Today card lists the mesversário and "in 5 days", and there is no separate
  "Next date" card

#### Scenario: Outsider
- **GIVEN** Cid, who is not a member of the couple
- **WHEN** he opens the address of the couple's Home
- **THEN** he sees his own Home or onboarding, never the couple's names or photos

### Requirement: Home counter start

Settings SHALL have a "Home counter" section where a member chooses what the Home counter
counts from: "Together since", shown with its date, or one of the couple's chapters, each
shown with its name and start date. "Together since" SHALL be chosen until a member picks a
chapter. The choice SHALL belong to the space, so both members see the same counter. When
the chosen chapter is deleted, the counter SHALL count from "Together since" again; when
its start date changes, the counter SHALL follow it.

#### Scenario: Choose a chapter
- **GIVEN** a member in Settings of a couple with a "dating" chapter from 2019-06-01
- **WHEN** they choose that chapter in "Home counter"
- **THEN** the Home counter of both members counts from 2019-06-01

#### Scenario: Back to "Together since"
- **GIVEN** a couple counting from a chapter
- **WHEN** a member chooses "Together since"
- **THEN** the counter counts from the space's start date again

#### Scenario: Chosen chapter deleted
- **GIVEN** a couple counting from their "engaged" chapter
- **WHEN** a member deletes that chapter
- **THEN** the counter counts from "Together since" and Settings shows it chosen

#### Scenario: Chapter of another couple
- **GIVEN** a member of one couple
- **WHEN** they try to set the counter start to a chapter of another couple
- **THEN** the request is refused and nothing changes

#### Scenario: Not a member
- **GIVEN** a signed-in person who is not a member of the couple
- **WHEN** they try to set the couple's counter start
- **THEN** the request is refused and nothing changes
