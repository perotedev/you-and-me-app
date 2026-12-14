## MODIFIED Requirements

### Requirement: Milestones grouped by chapter
The story SHALL show each milestone inside the chapter whose period contains its date, together with the couple's moments of that chapter, ordered by date, newest first. Milestones dated before the first chapter SHALL be shown in their own group, after every chapter. Moving, adding or deleting a chapter SHALL regroup milestones by their dates without changing the milestones.

#### Scenario: Milestone in its chapter
- **GIVEN** chapters dating (from 2021-03-10) and engaged (from 2024-12-24)
- **WHEN** the couple has "first trip" on 2022-07-02 and "proposal" on 2024-12-24
- **THEN** "first trip" appears in dating and "proposal" in engaged

#### Scenario: Chapter moved
- **GIVEN** the chapters and milestones of the previous scenario
- **WHEN** a member moves "engaged" to start on 2024-12-25
- **THEN** "proposal" now appears in dating, and its date is unchanged

#### Scenario: Before the first chapter
- **GIVEN** a first chapter starting on 2021-03-10
- **WHEN** the couple has "first date" on 2021-02-20
- **THEN** "first date" appears in a group shown after every chapter

#### Scenario: Newest milestone first
- **GIVEN** a dating chapter with "first date" on 2021-03-10 and "first kiss" on 2021-03-12
- **WHEN** a member opens the story
- **THEN** "first kiss" is shown above "first date"
