# Spec Delta

## MODIFIED Requirements

### Requirement: Moments list
The couple's moments SHALL be listed in the Story tab's timeline, newest first inside each chapter, each with its title, date or period, and a thumbnail of its first photo when it has photos. Home SHALL show the latest moments with "See all", which opens the Story tab, and SHALL say when there are no moments yet.

#### Scenario: Newest first
- **GIVEN** moments on 2023-02-14 and 2024-06-12 in the same chapter
- **WHEN** a member opens the Story tab
- **THEN** the 2024-06-12 moment is shown first

#### Scenario: See all from Home
- **GIVEN** a member on Home with moments
- **WHEN** they choose "See all"
- **THEN** the Story tab opens

#### Scenario: No moments
- **GIVEN** a couple with no moments
- **WHEN** a member opens Home
- **THEN** they see that there are no moments yet

#### Scenario: Another couple's moments
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Story tab
- **THEN** none of Ana's couple's moments are listed
