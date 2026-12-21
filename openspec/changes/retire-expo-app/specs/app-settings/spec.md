## MODIFIED Requirements

### Requirement: Settings order
The Settings tab SHALL show its sections in this order, each only when it applies: the member's profile (their photo and name), "Our space" (the space's name, "Together since" and leaving the couple), storage, inviting the partner (only while the couple has no partner and can still invite one), the Home counter, the language, the appearance (the member's gender: "Male", "Female" or "Other", which sets the app colors and can be changed but not cleared), celebrations, the install help, and the account (the signed-in e-mail, "Sign out" and, below it, "Delete account").

#### Scenario: Member with a partner
- **GIVEN** a member of a couple with both members
- **WHEN** they open Settings
- **THEN** they see their profile first, then "Our space", storage, the Home counter, the
  language, the appearance, celebrations, the install help and the account, and no invite
  section

#### Scenario: Member waiting for the partner
- **GIVEN** a member whose partner has not joined yet
- **WHEN** they open Settings
- **THEN** they see their profile, "Our space", storage, then how to invite the partner,
  then the Home counter and the remaining sections

#### Scenario: Signed-in person without a couple
- **GIVEN** a signed-in person in onboarding
- **WHEN** they look for their settings
- **THEN** onboarding shows the language choice and "Sign out", and there is no Settings tab

#### Scenario: Signed-out person
- **GIVEN** a person on the sign-in screen
- **WHEN** the screen opens
- **THEN** it is in the language they chose earlier on that device, or else in the
  browser's language, and there is no Settings screen to open

#### Scenario: Account section
- **GIVEN** any member of a couple
- **WHEN** they open Settings
- **THEN** the account section shows their e-mail, "Sign out" and, below it, "Delete account"

## ADDED Requirements

### Requirement: Settings before the couple's space

The first-access step and onboarding SHALL show the language choice and "Sign out" below
their content, as the only settings before the person belongs to a couple. The Settings tab
SHALL exist only for members of a couple. Its address SHALL send anyone else to the screen
for their state: sign-in, the first-access step or onboarding.

#### Scenario: Changing the language in onboarding
- **GIVEN** a signed-in person without a couple, reading onboarding in English
- **WHEN** they choose Español below onboarding
- **THEN** onboarding changes to Spanish at once

#### Scenario: Signing out before joining a space
- **GIVEN** a signed-in person on onboarding who does not want to create or join a space
- **WHEN** they choose "Sign out"
- **THEN** the app returns to the sign-in screen

#### Scenario: Settings address without a couple
- **GIVEN** a signed-in person who belongs to no couple
- **WHEN** they open the Settings address directly
- **THEN** onboarding opens, and no couple's settings are shown

## REMOVED Requirements

### Requirement: Reaching Settings
**Reason**: Settings is a tab for members of a couple only. Before a couple exists, the first-access step and onboarding hold the language and sign-out themselves, and signed-out people have no Settings screen.
**Migration**: See "Settings before the couple's space" and the tab bar in `app-navigation`.

### Requirement: Leaving Settings
**Reason**: With Settings only as a tab, there is no Settings screen outside the tab bar that needs "Back".
**Migration**: Members leave Settings through the other tabs, as `app-navigation` describes.
