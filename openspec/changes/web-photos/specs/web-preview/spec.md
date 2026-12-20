# Spec Delta

## MODIFIED Requirements

### Requirement: Settings

The Settings tab SHALL let the member change their name, profile photo, language,
appearance and celebration reminders (monthiversary and e-mail), with the same rules as the
app, and SHALL hold the install help, the push test and sign-out. It SHALL list what is
changed only in the app: the couple, invites, Google Drive, deleting the account and
reminders on the device.

#### Scenario: Change the name
- **GIVEN** a member in Settings
- **WHEN** they save a new name
- **THEN** the Home shows it, and the partner sees it in the app

#### Scenario: Invalid name
- **GIVEN** a member in Settings
- **WHEN** they save an empty name
- **THEN** they see the app's name error in their language and nothing is saved

#### Scenario: Change the palette
- **GIVEN** a member using the rose palette
- **WHEN** they choose blue in Appearance
- **THEN** the preview changes to the blue palette at once

#### Scenario: Change the language
- **GIVEN** a member reading the preview in English
- **WHEN** they choose Português in Settings
- **THEN** the preview changes to Portuguese and keeps it on the next visit on that device

#### Scenario: Sign out
- **GIVEN** a signed-in member
- **WHEN** they choose Sign out in Settings
- **THEN** this device's notifications are turned off and they return to sign-in

#### Scenario: No photo check
- **GIVEN** a member in Settings
- **WHEN** the tab opens
- **THEN** there is no "Photo check" section

## REMOVED Requirements

### Requirement: Photo check

**Reason:** It was a temporary check that phones keep the date and location of picked
photos. Real uploads now read the date, and the quick add groups photos by place.

**Migration:** None. The section and its `web.photos.*` keys are removed.
