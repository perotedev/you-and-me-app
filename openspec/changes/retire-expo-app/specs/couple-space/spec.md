## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Partner and home summary
**Reason**: The Home no longer counts only days and no longer shows the current chapter; the web Home shows the together hero instead. The couple's details and the partner are shown in Settings' "Our space".
**Migration**: See "Together hero on the Home" and "Home counter start" in this capability, and "Invite panel" in `couple-invite`.
