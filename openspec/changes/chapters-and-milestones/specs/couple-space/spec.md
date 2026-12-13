# couple-space (delta)

## MODIFIED Requirements

### Requirement: Onboarding into a couple
A signed-in person who has a name and belongs to no couple SHALL see an onboarding step offering to create the couple's space or to join one with an invite, and MUST NOT reach the couple's screens until they belong to a couple. Creating a space SHALL ask for a couple name (1 to 80 characters after trimming) and a start date that MUST NOT be in the future. The creator becomes its first member, and the space starts with a "dating" chapter on that date.

#### Scenario: New person creates the space
- **GIVEN** a signed-in person with a name and no couple
- **WHEN** they open the app
- **THEN** they see the onboarding step, not the home screen
- **AND WHEN** they create a space named "Ana & Bia" that started on 2023-02-14
- **THEN** the space exists with that name and date, they are its only member, its story has a "dating" chapter starting on 2023-02-14, and the home screen opens

#### Scenario: Invalid couple details
- **GIVEN** the create-space form
- **WHEN** the name is empty, only spaces or longer than 80 characters, or the start date is later than today
- **THEN** the space is not created and the form says what to fix, in the app language

#### Scenario: Member skips onboarding
- **GIVEN** a person who already belongs to a couple
- **WHEN** they open the app
- **THEN** the home screen opens directly

### Requirement: Partner and home summary
The home screen SHALL show the couple name, the partner's name and photo when there is a partner, how many days the couple has been together counted from the start date, using the app language's plural rules, and the current chapter with the date it started. It SHALL open the couple's story. Settings SHALL show the couple details and the partner. A member without a partner SHALL see that the partner has not joined yet and how to invite them.

#### Scenario: Couple with a partner
- **GIVEN** a couple "Ana & Bia" that started 100 days ago, with both members
- **WHEN** Ana opens the home screen
- **THEN** she sees "Ana & Bia", Bia's name and photo, and that they have been together for 100 days

#### Scenario: Current chapter on home
- **GIVEN** a couple whose latest chapter is "engaged", started on 2024-12-24
- **WHEN** a member opens the home screen
- **THEN** they see "engaged" in the app language with its start date, and can open the story from there

#### Scenario: No chapters
- **GIVEN** a couple who deleted every chapter
- **WHEN** a member opens the home screen
- **THEN** no current chapter is shown, and the story can still be opened

#### Scenario: Waiting for the partner
- **GIVEN** a couple with only its creator
- **WHEN** the creator opens the home screen
- **THEN** they see that their partner has not joined yet and a way to invite them
