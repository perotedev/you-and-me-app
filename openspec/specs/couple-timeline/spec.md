# couple-timeline Specification

## Purpose

The couple's story on the Story tab: chapters, milestones and moments in date order, kept up
to date as either partner changes them, with one button to add to it.

## Requirements

### Requirement: One timeline of the couple's story
The Story tab SHALL show the couple's chapters, milestones and moments as one timeline. Each moment SHALL appear inside the chapter whose period contains its date, using the start date for a moment that lasted several days, the same way as milestones. Moments and milestones dated before the first chapter SHALL appear in their own group. Chapters SHALL be shown newest first, with the current chapter marked, and the group before the first chapter SHALL come last.

#### Scenario: Moment in its chapter
- **GIVEN** chapters dating (from 2021-03-10) and engaged (from 2024-12-24)
- **WHEN** the couple has the moment "Trip to Chile" from 2025-01-03 to 2025-01-15 and the moment "First dinner" on 2021-03-10
- **THEN** "Trip to Chile" appears in engaged and "First dinner" appears in dating

#### Scenario: Period across chapters
- **GIVEN** chapters dating (from 2021-03-10) and engaged (from 2024-12-24)
- **WHEN** the couple has the moment "Holidays" from 2024-12-20 to 2025-01-02
- **THEN** "Holidays" appears in dating, the chapter of its start date, and only once

#### Scenario: Newest chapter first
- **GIVEN** chapters dating, living together and engaged, with engaged current
- **WHEN** a member opens the Story tab
- **THEN** engaged is shown first and marked as current, then living together, then dating

#### Scenario: Before the first chapter
- **GIVEN** a first chapter starting on 2021-03-10
- **WHEN** the couple has the moment "Met at the party" on 2021-01-15
- **THEN** it appears in the group before the first chapter, after every chapter

#### Scenario: No chapters
- **GIVEN** a couple who deleted every chapter and has moments and milestones
- **WHEN** a member opens the Story tab
- **THEN** every moment and milestone is shown in one group, and the tab offers a way to add a chapter

### Requirement: Order inside a chapter
Inside each chapter and in the group before the first chapter, entries SHALL be ordered by date, newest first. On the same date, milestones SHALL come before moments, and entries of the same kind SHALL keep the order in which they were created, newest first.

#### Scenario: Mixed entries
- **GIVEN** an engaged chapter with the milestone "proposal" on 2024-12-24 and the moments "Trip to Chile" on 2025-01-03 and "Engagement dinner" on 2024-12-26
- **WHEN** a member opens the Story tab
- **THEN** engaged shows "Trip to Chile", then "Engagement dinner", then "proposal"

#### Scenario: Same date
- **GIVEN** the milestone "wedding" and the moment "Wedding party" both on 2025-09-06
- **WHEN** a member opens the Story tab
- **THEN** "wedding" is shown above "Wedding party"

### Requirement: Timeline entries
A moment on the timeline SHALL show its title, its date or period in the app language, its number of photos, and the thumbnail of its first photo. While the thumbnail loads, it SHALL show the loading placeholder, and a moment without photos SHALL show a moment icon instead. A milestone SHALL show its name, date and note, with its cover or the milestone icon as `couple-milestones` describes. Choosing a moment or a milestone SHALL open its screen, and its "Back" SHALL return to the Story tab where it was.

#### Scenario: Opening a moment
- **GIVEN** a member on the Story tab
- **WHEN** they choose the moment "Trip to Chile"
- **THEN** the moment's screen opens, and "Back" returns to the Story tab with the tab bar

#### Scenario: Photo still loading
- **GIVEN** a moment with photos on a slow connection
- **WHEN** the timeline is shown
- **THEN** the moment shows the loading placeholder where its thumbnail will appear, not a blank box

#### Scenario: Photo in a disconnected Drive
- **GIVEN** a couple whose Drive was disconnected
- **WHEN** a member opens the Story tab
- **THEN** each moment still shows its thumbnail, which is kept in the app's storage

#### Scenario: Opening a milestone
- **GIVEN** a member on the Story tab
- **WHEN** they choose the milestone "Wedding"
- **THEN** the milestone's screen opens, not its form

### Requirement: Adding inside a chapter
Each chapter on the timeline SHALL offer "Add milestone" and "Add moment". Each SHALL open its form with the date set to the chapter's start date, which the member MAY change; the saved entry SHALL appear in the chapter its date falls in.

#### Scenario: Moment added in an earlier chapter
- **GIVEN** a friendship chapter from 2019-08-01 to 2021-03-09
- **WHEN** a member chooses "Add moment" in friendship and saves "Concert" on 2020-11-20 with two photos
- **THEN** "Concert" appears in friendship with its cover thumbnail

#### Scenario: Date changed to another chapter
- **GIVEN** a member who chose "Add milestone" in friendship
- **WHEN** they change the date to 2022-07-02, inside dating, and save
- **THEN** the milestone appears in dating

### Requirement: Timeline follows changes
After a member saves or deletes a chapter, milestone or moment, the timeline, the Home and the gallery SHALL show the change without reloading the page. Changes the partner made SHALL show when the app is opened again or comes back to the front. Entries SHALL be regrouped by their dates without changing them.

#### Scenario: Moment date changed
- **GIVEN** the moment "First dinner" on 2021-03-10 in dating
- **WHEN** a member changes its date to 2025-01-05 and returns to the Story tab
- **THEN** "First dinner" appears in engaged

#### Scenario: Partner adds a moment
- **GIVEN** Ana with the app open in the background while Bia creates "Picnic" on her phone
- **WHEN** Ana brings the app back to the front and opens the Story tab
- **THEN** "Picnic" appears in its chapter

#### Scenario: Another couple does not see the change
- **GIVEN** Bia creates "Picnic" in the couple she shares with Ana
- **WHEN** Cid, a member of another couple, opens his Story tab
- **THEN** "Picnic" does not appear

### Requirement: Only members see the timeline
The timeline SHALL show only the chapters, milestones and moments of the person's own couple. A person from another couple, a former partner who left and a signed-out person MUST NOT see any of them.

#### Scenario: Another couple
- **GIVEN** Cid, a member of another couple, who opens a link to Ana's story
- **WHEN** the app loads
- **THEN** he sees only his own couple's timeline, with none of Ana's entries

#### Scenario: Former partner
- **GIVEN** a person who left Ana's couple and is back in onboarding
- **WHEN** they open the app
- **THEN** they see no Story tab and none of the couple's entries

#### Scenario: Signed out
- **GIVEN** a signed-out person who opens the Story tab's address
- **WHEN** the app loads
- **THEN** they are on sign-in and see none of the couple's entries

### Requirement: One add button on the Story tab

The Story tab SHALL offer adding a chapter or a milestone through one floating button at the
bottom end of the screen, labelled "Add to the story", in the same place as the "+" on Home
and Photos, and SHALL NOT show separate add buttons at the top. Tapping it SHALL open a
menu above it with "Chapter" and "Milestone"; choosing one SHALL close the menu and open
that form. The timeline SHALL keep its last entry visible above the button.

#### Scenario: Add a chapter from the menu
- **GIVEN** a member on the Story tab
- **WHEN** they tap the floating button and choose "Chapter"
- **THEN** the menu closes and the new chapter form opens

#### Scenario: Add a milestone from the menu
- **GIVEN** a member on the Story tab
- **WHEN** they tap the floating button and choose "Milestone"
- **THEN** the menu closes and the new milestone form opens

#### Scenario: Close without choosing
- **GIVEN** the menu is open
- **WHEN** the member taps the button again, taps outside the menu, or presses Esc
- **THEN** the menu closes, no form opens, and the timeline stays where it was

#### Scenario: Read by a screen reader
- **GIVEN** a member using a screen reader
- **WHEN** they reach the floating button
- **THEN** it is announced as a button to add to the story, whether its menu is open or closed, and each option is announced by its name

#### Scenario: Per-chapter actions stay
- **GIVEN** a couple with chapters
- **WHEN** a member opens the Story tab
- **THEN** each chapter still offers "Add milestone" and "Add moment" with the chapter's start date

#### Scenario: Person without a couple
- **GIVEN** a signed-in person who is not a member of any couple
- **WHEN** they try to open the Story tab
- **THEN** they are sent to onboarding and no add menu is offered
