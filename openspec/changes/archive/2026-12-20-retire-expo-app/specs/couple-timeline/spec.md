## MODIFIED Requirements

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
