## ADDED Requirements

### Requirement: Reaching Settings
Settings SHALL be reachable from every signed-in screen, without a bar reserved for it on every screen. The first-access step, the "create or join a space" screen and the couple's home SHALL show a "Settings" link at the top; every other signed-in screen SHALL lead back to one of them through its "Back" or "Close". A signed-out person SHALL reach Settings from the sign-in screen, as today.

#### Scenario: From the create or join screen
- **GIVEN** a signed-in person without a couple on the "create or join a space" screen
- **WHEN** they choose "Settings"
- **THEN** Settings opens with the language, the appearance and the account

#### Scenario: From the first-access step
- **GIVEN** a signed-in person who has not entered their name and gender yet
- **WHEN** they choose "Settings" on that step
- **THEN** Settings opens with the language, the appearance and the account

#### Scenario: From a screen inside the space
- **GIVEN** a member viewing a moment
- **WHEN** they choose "Back" and then "Settings" on home
- **THEN** Settings opens

#### Scenario: Former member
- **GIVEN** a person who left their couple and is back in onboarding
- **WHEN** they choose "Settings"
- **THEN** Settings shows no couple's details, only the language, the appearance and the account

### Requirement: Leaving Settings
Settings SHALL always offer "Back". It SHALL return to the previous screen, or, when there is none, to the person's home for their state: sign-in, the first-access step, onboarding or the couple's home.

#### Scenario: Back to where they were
- **GIVEN** a signed-in person who opened Settings from the first-access step
- **WHEN** they choose "Back"
- **THEN** they are on the first-access step again

#### Scenario: Settings opened directly
- **GIVEN** a member who reloads Settings in a web browser, so there is no previous screen
- **WHEN** they choose "Back"
- **THEN** the couple's home opens

#### Scenario: Outsider link
- **GIVEN** a signed-in person who is not a member of any couple and opens Settings directly
- **WHEN** they choose "Back"
- **THEN** onboarding opens, not another couple's home

