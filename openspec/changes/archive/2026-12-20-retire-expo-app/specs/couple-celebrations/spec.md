## MODIFIED Requirements

### Requirement: Celebrations screen

The Celebrations page SHALL list every celebration from today through the next twelve
months, grouped by month and ordered by date, and today's "on this day" entries at the top.
"On this day" entries of later dates SHALL NOT be listed ahead of time. It SHALL open from
the Today card's "See all" and from a celebration notification, and "Back" SHALL return to
where the member came from, or to the Home when it was opened directly. Its rows SHALL
open as the Today card's rows do, and a photo SHALL show a skeleton while it loads.

#### Scenario: Next twelve months
- **GIVEN** a couple with a wedding on 14 February and a dating chapter started on the 10th
- **WHEN** a member opens the Celebrations page on 1 January
- **THEN** it shows each mesversário on the 10th, the wedding anniversary in February, and
  the couple's day of their country, grouped by month

#### Scenario: See all
- **GIVEN** a member on the Home with the Today card
- **WHEN** they choose "See all" and then "Back"
- **THEN** the Celebrations page opens, and "Back" returns to the Home

#### Scenario: From a notification
- **GIVEN** a celebration notification on the member's device
- **WHEN** they tap it
- **THEN** the app opens on the Celebrations page, and "Back" leads to the Home

#### Scenario: Signed out
- **GIVEN** a signed-out visitor
- **WHEN** they open the Celebrations page's address
- **THEN** they are sent to sign-in and see no celebrations

### Requirement: Opening a date without its own entry

Tapping a row for a mesversário, a round day count or the couple's day SHALL open the
Photos tab when the row shows a photo. A chapter anniversary SHALL keep opening the Story
tab, and a moment or milestone SHALL keep opening that entry. A row that shows only the
icon SHALL not open anything.

#### Scenario: Open the gallery from the mesversário
- **GIVEN** the mesversário row shows a photo
- **WHEN** the member taps it
- **THEN** the Photos tab opens

#### Scenario: Chapter anniversary still opens the story
- **GIVEN** a chapter anniversary row with a photo
- **WHEN** the member taps it
- **THEN** the Story tab opens

#### Scenario: Icon only
- **GIVEN** a mesversário with no photo within 15 days of the chapter's start
- **WHEN** the member taps the mesversário row
- **THEN** nothing opens
