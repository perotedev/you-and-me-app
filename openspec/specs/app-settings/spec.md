# app-settings Specification

## Purpose

Define what the Settings screen shows and in which order, so the couple's own information
comes first and personal preferences and the account come after it.

## Requirements

### Requirement: Settings order
Settings SHALL show its sections in this order, each only when it applies: the couple's details (name, start date, partner, edit and leave), inviting the partner (only while the couple has no partner and can still invite one), the person's profile (their photo and name), the app language, the appearance (the person's gender: "Male", "Female" or "Other", which sets the app colors and can be changed but not cleared), and the account (the signed-in e-mail, "Sign out" and, below it, "Delete account"). A signed-out person SHALL see only the language section.

#### Scenario: Member with a partner
- **GIVEN** a member of a couple with both members
- **WHEN** they open Settings
- **THEN** they see the couple's details first, then their profile, then the language, then the appearance, then the account, and no invite section

#### Scenario: Member waiting for the partner
- **GIVEN** a member whose partner has not joined yet
- **WHEN** they open Settings
- **THEN** they see the couple's details, then how to invite the partner, then their profile, then the language, then the appearance, then the account

#### Scenario: Signed-in person without a couple
- **GIVEN** a signed-in person in onboarding
- **WHEN** they open Settings
- **THEN** they see their profile, then the language, then the appearance, then the account

#### Scenario: Signed-out person
- **GIVEN** a person on the sign-in screen
- **WHEN** they open Settings
- **THEN** they see only the language section

#### Scenario: Account section
- **GIVEN** any signed-in person
- **WHEN** they open Settings
- **THEN** the account section shows their e-mail, "Sign out" and, below it, "Delete account"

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
