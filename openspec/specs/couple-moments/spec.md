# couple-moments Specification

## Purpose

Let a couple keep the moments of their life together, each with a title, when it happened,
where and what happened, in the language it was written in, so photos and later features
(timeline, AI, search) have something to belong to.

## Requirements

### Requirement: Moment details
A moment SHALL have a title (1 to 120 characters after trimming), the date it happened, an optional end date for a period, an optional place (up to 120 characters) and an optional description (up to 2000 characters). Dates MUST NOT be in the future, and an end date MUST NOT be before the start date. Invalid input MUST NOT be saved and the form SHALL say what to fix in the app language.

#### Scenario: One-day moment
- **GIVEN** a member of a couple
- **WHEN** they create "Dinner at Lume" on 2024-06-12 with place "Porto"
- **THEN** the couple has the moment with that title, date and place

#### Scenario: Period
- **GIVEN** a member of a couple
- **WHEN** they create "Trip to Chile" from 2024-01-03 to 2024-01-15
- **THEN** the moment is shown with that period

#### Scenario: Invalid moment
- **GIVEN** the new-moment form
- **WHEN** the title is blank, a date is in the future, or the end date is before the start date
- **THEN** nothing is saved and the form says what to fix

### Requirement: Moment language
A moment SHALL store its language (en, pt-BR or es). It SHALL default to the author's app language when the moment is created, and the author MAY choose another of the three before saving.

#### Scenario: Default language
- **GIVEN** a member using the app in Portuguese
- **WHEN** they create a moment without changing the language
- **THEN** the moment's language is pt-BR

#### Scenario: Chosen language
- **GIVEN** a member using the app in Portuguese
- **WHEN** they choose English and create the moment
- **THEN** the moment's language is en

### Requirement: Moments list
The couple's moments SHALL be listed newest first by date, each with its title, date or period, and a thumbnail of its first photo when it has photos. The list SHALL be reachable from home and SHALL show an empty state with a way to create the first moment.

#### Scenario: Newest first
- **GIVEN** moments on 2023-02-14 and 2024-06-12
- **WHEN** a member opens the moments list
- **THEN** the 2024-06-12 moment is shown first

#### Scenario: No moments
- **GIVEN** a couple with no moments
- **WHEN** a member opens the moments list
- **THEN** they see that there are no moments yet and a way to create one

### Requirement: Members manage moments
Either member of a couple SHALL be able to create, view and delete its moments, deletion only after confirming; deleting a moment SHALL delete its photos. Moments SHALL be visible only to the members of their couple and MUST be deleted with the couple's space. Anyone else, including a person from another couple, a former partner who left, and a signed-out caller, MUST NOT read, create, change or delete them.

#### Scenario: Partner sees the moment
- **GIVEN** Ana created a moment in the couple she shares with Bia
- **WHEN** Bia opens the moments list
- **THEN** she sees Ana's moment

#### Scenario: Deleting a moment
- **GIVEN** a moment with three photos
- **WHEN** a member deletes it and confirms
- **THEN** the moment and its three photos are gone and their space is freed

#### Scenario: Outsider
- **GIVEN** a person from another couple
- **WHEN** they try to read, create, change or delete the couple's moments
- **THEN** nothing is returned or changed
