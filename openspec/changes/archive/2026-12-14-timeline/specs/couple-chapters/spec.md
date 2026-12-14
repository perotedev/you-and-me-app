## MODIFIED Requirements

### Requirement: Chapter types and names
A chapter SHALL have a type from the list friendship, dating, living together, engaged, married, with children, golden years, or custom, and a start date. A chapter of a listed type SHALL be shown with that type's name in the app language unless the couple gave it their own name; a custom chapter MUST have a name. A name SHALL be 1 to 60 characters after trimming. The start date MUST NOT be later than today. A couple MAY add chapters dated before their first one at any time.

#### Scenario: Listed type shown in the app language
- **GIVEN** a couple with an "engaged" chapter and no name of their own
- **WHEN** one partner views the story in Portuguese and the other in Spanish
- **THEN** each sees the chapter named in their own app language

#### Scenario: New stage types
- **GIVEN** a member adding a chapter
- **WHEN** they choose "with children" starting on 2026-05-02
- **THEN** the chapter is saved and shown with the "with children" name in the app language

#### Scenario: Earlier chapter added by hand
- **GIVEN** a couple whose first chapter is dating from 2021-03-10
- **WHEN** a member adds "friendship" starting on 2019-08-01
- **THEN** friendship runs from 2019-08-01 to 2021-03-09, and milestones and moments dated in that period appear inside it

#### Scenario: Custom chapter
- **GIVEN** a member adding a chapter
- **WHEN** they choose a custom chapter named "Living abroad" starting on 2024-06-01
- **THEN** the chapter is saved and shown as "Living abroad" in every language

#### Scenario: Invalid chapter
- **GIVEN** a member adding or editing a chapter
- **WHEN** the type is custom without a name, the type is not in the list, a name is longer than 60 characters, or the start date is later than today
- **THEN** nothing is saved and the form says what to fix, in the app language

#### Scenario: Non-member adds a chapter
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to add a "golden years" chapter to that couple
- **THEN** nothing is saved

### Requirement: First chapter
Creating a couple's space SHALL ask the couple's current stage, any listed chapter type except custom, with dating chosen by default, and SHALL start the space with one chapter of that stage on the couple's start date. Spaces that existed before chapters were introduced SHALL receive a "dating" chapter once. The first chapter is an ordinary chapter: members can rename, move or delete it, and changing the couple's start date later SHALL NOT change any chapter.

#### Scenario: New space
- **GIVEN** a person creating a space that started on 2018-02-14 and choosing "married"
- **WHEN** the space is created
- **THEN** its story has one chapter, "married", starting on 2018-02-14, and it is the current chapter

#### Scenario: Default stage
- **GIVEN** a person creating a space without changing the stage
- **WHEN** the space is created
- **THEN** its first chapter is "dating" on the couple's start date

#### Scenario: Invalid stage
- **GIVEN** a request to create a space with a stage outside the list, or "custom"
- **WHEN** it is sent
- **THEN** no space is created and the form shows a generic error

#### Scenario: Space created before chapters existed
- **GIVEN** a space created before chapters, with no chapters
- **WHEN** chapters were introduced
- **THEN** the space has a "dating" chapter starting on its start date

#### Scenario: Story with no chapters
- **GIVEN** a couple who deleted every chapter
- **WHEN** a member opens the story
- **THEN** they see that there are no chapters yet and a way to add one, and no chapter is created on their behalf
