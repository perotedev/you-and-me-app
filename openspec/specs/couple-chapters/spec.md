# couple-chapters Specification

## Purpose

Let a couple tell their story as one line of chapters (dating, living together, engaged,
married, or their own names), each starting on a date and lasting until the next, so
everything they keep later has a phase of the relationship to belong to.

## Requirements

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

### Requirement: One sequential timeline
A couple's chapters SHALL form one timeline ordered by start date, with no overlap and no two chapters starting on the same date. Each chapter SHALL last from its start date until the day before the next chapter starts; the latest chapter whose start date is not after today SHALL be the current chapter and has no end. Adding, moving or deleting a chapter SHALL change the neighbouring chapters' ends accordingly, without other edits.

#### Scenario: Next chapter ends the previous one
- **GIVEN** a couple with a "dating" chapter that started on 2021-03-10
- **WHEN** a member adds an "engaged" chapter starting on 2024-12-24
- **THEN** "dating" runs from 2021-03-10 to 2024-12-23 and "engaged" is the current chapter

#### Scenario: Chapter added in between
- **GIVEN** chapters "dating" from 2021-03-10 and "engaged" from 2024-12-24
- **WHEN** a member adds "living together" starting on 2023-05-01
- **THEN** the timeline is dating (2021-03-10 to 2023-04-30), living together (2023-05-01 to 2024-12-23), engaged (from 2024-12-24)

#### Scenario: Two chapters on one date
- **GIVEN** a chapter starting on 2024-12-24
- **WHEN** a member adds or moves another chapter to start on 2024-12-24
- **THEN** nothing is saved and the form says that a chapter already starts on that date

#### Scenario: Deleting a chapter
- **GIVEN** chapters dating, living together and engaged in that order
- **WHEN** a member deletes "living together" after confirming
- **THEN** "dating" now lasts until the day before "engaged" starts, and nothing else changes

### Requirement: First chapter
Creating a couple's space SHALL let the person say whether the couple's start date also
starts a stage, any listed chapter type except custom, with no stage chosen by default. When
they choose a stage, the space SHALL start with one chapter of that stage on the couple's
start date; when they do not, the space SHALL start with no chapters, and no chapter SHALL
be created on their behalf. Spaces that existed before chapters were introduced SHALL
receive a "dating" chapter once. The first chapter is an ordinary chapter: members can
rename, move or delete it, and changing the couple's start date later SHALL NOT change any
chapter.

#### Scenario: New space
- **GIVEN** a person creating a space that started on 2018-02-14 and choosing "married"
- **WHEN** the space is created
- **THEN** its story has one chapter, "married", starting on 2018-02-14, and it is the current chapter

#### Scenario: Default stage
- **GIVEN** a person creating a space without choosing a stage
- **WHEN** the space is created
- **THEN** the space has no chapters

#### Scenario: Invalid stage
- **GIVEN** a request to create a space with a stage outside the list, or "custom"
- **WHEN** it is sent
- **THEN** no space is created and the form shows a generic error

#### Scenario: Not signed in
- **GIVEN** a request to create a space from someone who is not signed in
- **WHEN** it is sent
- **THEN** it is refused and no space or chapter is created

#### Scenario: Space created before chapters existed
- **GIVEN** a space created before chapters, with no chapters
- **WHEN** chapters were introduced
- **THEN** the space has a "dating" chapter starting on its start date

#### Scenario: Story with no chapters
- **GIVEN** a couple who deleted every chapter
- **WHEN** a member opens the story
- **THEN** they see that there are no chapters yet and a way to add one, and no chapter is created on their behalf

### Requirement: Members manage chapters
Either member of a couple SHALL be able to add, edit and delete its chapters, deletion only after confirming. Chapters SHALL be visible only to the members of their couple and MUST be deleted with the couple's space. Anyone else, including a person from another couple, a former partner who left, and a signed-out caller, MUST NOT read, add, change or delete them.

#### Scenario: Partner edits a chapter
- **GIVEN** a couple with two members and a "dating" chapter
- **WHEN** one member renames it to "Our beginning"
- **THEN** the other member sees "Our beginning" the next time the story loads

#### Scenario: Deletion is cancelled
- **GIVEN** a member on the delete confirmation of a chapter
- **WHEN** they cancel
- **THEN** the chapter is unchanged

#### Scenario: Non-member reads or changes chapters
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they request that couple's chapters, or try to add, change or delete one, or to add a chapter to that couple
- **THEN** nothing is returned and nothing changes

#### Scenario: Former partner
- **GIVEN** a person who left a couple
- **WHEN** they request or change that couple's chapters
- **THEN** nothing is returned and nothing changes

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests or changes any chapter
- **THEN** nothing is returned and nothing changes

#### Scenario: Space deleted
- **GIVEN** a couple whose last member leaves
- **WHEN** the space is deleted
- **THEN** its chapters are deleted with it
