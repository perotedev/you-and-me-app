# Spec Delta

## ADDED Requirements

### Requirement: One add button on the Story tab

The Story tab SHALL offer adding a chapter or a milestone through one floating button at the
bottom end of the screen, the same button used on Home and Gallery, and SHALL NOT show
separate add buttons at the top. Tapping it SHALL open a menu above it with "Chapter" and
"Milestone"; choosing one SHALL close the menu and open that form. The timeline SHALL keep
its last entry visible above the button.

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
- **WHEN** the member taps the button again, taps outside the menu, or presses Back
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
- **THEN** they are sent to the couple setup and no add menu is offered
