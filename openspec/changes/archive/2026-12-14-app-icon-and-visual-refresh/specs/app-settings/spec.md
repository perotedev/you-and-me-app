## MODIFIED Requirements

### Requirement: Reaching Settings
Settings SHALL be reachable from every signed-in screen. A member of a couple SHALL reach it from the Settings tab of the tab bar; screens shown over a tab SHALL lead back to it through their "Back" or "Close". The first-access step and the "create or join a space" screen, which have no tab bar, SHALL show a "Settings" icon button at the top. A signed-out person SHALL reach Settings from the sign-in screen, as today.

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
- **WHEN** they choose "Back" and then the Settings tab
- **THEN** Settings opens

#### Scenario: From the tab bar
- **GIVEN** a member on Home
- **WHEN** they choose the Settings tab
- **THEN** Settings opens with the couple's details, storage, profile, language, appearance and account, and the Settings tab is marked as selected

#### Scenario: Former member
- **GIVEN** a person who left their couple and is back in onboarding
- **WHEN** they choose "Settings"
- **THEN** Settings shows no couple's details, only the language, the appearance and the account

### Requirement: Leaving Settings
When Settings is opened outside the tab bar (signed out, on the first-access step or without a couple), it SHALL offer "Back". "Back" SHALL return to the previous screen, or, when there is none, to the person's home for their state: sign-in, the first-access step, onboarding or the couple's home. When Settings is a tab, the person SHALL leave it through the other tabs, and it SHALL NOT show "Back".

#### Scenario: Back to where they were
- **GIVEN** a signed-in person who opened Settings from the first-access step
- **WHEN** they choose "Back"
- **THEN** they are on the first-access step again

#### Scenario: Settings opened directly
- **GIVEN** a member who reloads Settings in a web browser, so there is no previous screen
- **WHEN** the screen loads
- **THEN** Settings is shown as the Settings tab, and choosing the Home tab opens the couple's home

#### Scenario: Outsider link
- **GIVEN** a signed-in person who is not a member of any couple and opens Settings directly
- **WHEN** they choose "Back"
- **THEN** onboarding opens, not another couple's home

#### Scenario: Leaving the Settings tab
- **GIVEN** a member on the Settings tab
- **WHEN** they choose the Moments tab
- **THEN** the moments list opens
