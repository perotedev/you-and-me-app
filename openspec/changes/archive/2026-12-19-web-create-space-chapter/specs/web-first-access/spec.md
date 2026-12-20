# Spec Delta

## MODIFIED Requirements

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
