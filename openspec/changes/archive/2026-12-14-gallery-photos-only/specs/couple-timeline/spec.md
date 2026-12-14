# Spec Delta

## MODIFIED Requirements

### Requirement: Timeline follows changes
The timeline SHALL reflect adding, editing or deleting a chapter, milestone or moment the next time the Story tab is shown, including changes the partner made, and SHALL regroup entries by their dates without changing them.

#### Scenario: Moment date changed
- **GIVEN** the moment "First dinner" on 2021-03-10 in dating
- **WHEN** a member changes its date to 2025-01-05 and returns to the Story tab
- **THEN** "First dinner" appears in engaged

#### Scenario: Partner adds a moment
- **GIVEN** Ana on the Gallery tab while Bia creates "Picnic" on her phone
- **WHEN** Ana opens the Story tab
- **THEN** "Picnic" appears in its chapter

#### Scenario: Another couple does not see the change
- **GIVEN** Bia creates "Picnic" in the couple she shares with Ana
- **WHEN** Cid, a member of another couple, opens his Story tab
- **THEN** "Picnic" does not appear
