# Spec Delta

## MODIFIED Requirements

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
