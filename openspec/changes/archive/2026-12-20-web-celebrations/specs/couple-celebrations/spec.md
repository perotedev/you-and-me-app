## MODIFIED Requirements

### Requirement: Home Today card

The Home SHALL show a "Today" card when the couple's space has chapters, milestones or
moments. The card SHALL list today's celebrations and the next three upcoming dates, with
their dates in the member's language and, for the upcoming dates, how many days are left.
Tapping a moment or milestone entry SHALL open it; a chapter anniversary SHALL open the
Story tab. A link SHALL open the Celebrations screen.

#### Scenario: Nothing today
- **GIVEN** a couple with dates but none today
- **WHEN** a member opens the Home
- **THEN** the card says there is nothing to celebrate today and shows the next three dates

#### Scenario: Days left
- **GIVEN** a couple whose next date is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the card lists the mesversário with its date and "in 5 days"

#### Scenario: Empty space
- **GIVEN** a couple with no chapters, milestones or moments
- **WHEN** a member opens the Home
- **THEN** no Today card is shown

#### Scenario: Photos loading
- **GIVEN** an "on this day" entry with a cover photo
- **WHEN** the photo is still loading
- **THEN** a skeleton is shown in its place
