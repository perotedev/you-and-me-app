# Spec Delta

## MODIFIED Requirements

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
- **WHEN** they choose the Gallery tab
- **THEN** the couple's photos open
