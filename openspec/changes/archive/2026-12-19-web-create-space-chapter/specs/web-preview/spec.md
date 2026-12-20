# Spec Delta

## MODIFIED Requirements

### Requirement: Together hero on the Home

The Home SHALL show the couple's names and photos (next requirement), how long the couple
has been together as years, months and days, a clock of the hours, minutes and seconds
that keeps running, and the next special date with how many days are left. The counter
SHALL count from the space's counter start (next requirement): the "Together since" date by
default, or the start of the chapter chosen in Settings. Dates SHALL be shown in the
member's language. While a photo loads, its place SHALL show a skeleton.

#### Scenario: Together counter
- **GIVEN** a couple together since 18 November 2025, counting from "Together since"
- **WHEN** a member opens the Home on 18 December 2026
- **THEN** the hero shows 1 year, 1 month and 0 days together, and the clock keeps counting

#### Scenario: Next special date
- **GIVEN** a couple whose next celebration is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the hero shows the mesversário and "in 5 days"

#### Scenario: No chapters yet
- **GIVEN** a couple together since 10 March 2021, without chapters
- **WHEN** a member opens the Home
- **THEN** the hero shows both photos and the counter from 10 March 2021

#### Scenario: Counting from a chapter
- **GIVEN** a couple together since 10 March 2021 who chose their "engaged" chapter, which
  starts on 5 May 2024, in Settings
- **WHEN** a member opens the Home
- **THEN** the counter counts from 5 May 2024

## ADDED Requirements

### Requirement: Counter start in Settings

Settings SHALL keep the member's profile as its first section, and SHALL have a "Home
counter" section where a member chooses what the Home counter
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
