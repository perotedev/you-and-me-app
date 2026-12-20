# Spec Delta

## MODIFIED Requirements

### Requirement: Settings

The Settings tab SHALL start with the member's profile and SHALL let the member change
their name, profile photo, language, appearance and celebration reminders (monthiversary
and e-mail), edit the space's name and "Together since" date, see and change where photos are kept
(storage), leave the couple, and delete their account, with the same rules as the app. It
SHALL hold the install help, the push test and sign-out, and SHALL list what is not on the
web yet: reminders on the device.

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

#### Scenario: Change "Together since"
- **GIVEN** a couple together since 7 December 2026 whose Home counter counts from
  "Together since"
- **WHEN** a member changes the date to 18 November 2026 in "Our space" and saves
- **THEN** both members' Home counters count from 18 November 2026

#### Scenario: Invalid space details
- **GIVEN** a member editing "Our space"
- **WHEN** they save an empty name or a date in the future
- **THEN** they see the matching error in their language and nothing is saved

#### Scenario: Delete the account with a partner
- **GIVEN** a member whose partner is in the space
- **WHEN** they choose "Delete account", read that the partner keeps the space, type the
  confirmation word of their language and confirm
- **THEN** their account is deleted, this device returns to sign-in with the "account
  deleted" notice, and the partner keeps the space and everything in it

#### Scenario: Delete the account alone
- **GIVEN** a member alone in the space
- **WHEN** they confirm the deletion with the confirmation word
- **THEN** their account and the space, with its moments and photos, are deleted

#### Scenario: Wrong confirmation word
- **GIVEN** the delete-account confirmation
- **WHEN** the typed word does not match the confirmation word
- **THEN** the confirm button stays disabled and nothing is deleted

#### Scenario: Deletion fails
- **GIVEN** the delete-account confirmation with the right word
- **WHEN** the deletion fails
- **THEN** the member stays signed in and sees that the account could not be deleted

#### Scenario: Not a member
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to change that couple's name or date
- **THEN** the request is refused and nothing changes

#### Scenario: No photo check
- **GIVEN** a member in Settings
- **WHEN** the tab opens
- **THEN** there is no "Photo check" section

#### Scenario: Coming soon to the web
- **GIVEN** a member in Settings
- **WHEN** the tab opens
- **THEN** "Coming soon to the web" lists reminders on the device, and neither leaving the
  couple nor Google Drive

#### Scenario: Leave with a partner
- **GIVEN** Ana and Bia in a space, Bia in "Our space"
- **WHEN** Bia chooses "Leave the couple", reads that Ana keeps the space and can invite her back, and confirms
- **THEN** Bia sees the onboarding step and no longer reads the couple, and Ana keeps the space without a partner

#### Scenario: Leave as the last member
- **GIVEN** Ana alone in her space
- **WHEN** she chooses "Leave the couple", reads that the space and everything in it are deleted and can be restored for 24 hours, and confirms
- **THEN** she sees the onboarding step with the option to restore that space

#### Scenario: Leave with a connected Drive
- **GIVEN** Bia connected her own Drive
- **WHEN** she opens the leave confirmation and confirms
- **THEN** the confirmation said her Google Drive is disconnected and the photos already in it stay there, and after leaving her Drive is disconnected and its access revoked at Google

#### Scenario: Leaving cancelled
- **GIVEN** a member on the leave confirmation
- **WHEN** they cancel or press Esc
- **THEN** nothing changes and their Drive, if any, stays connected

#### Scenario: Leaving fails
- **GIVEN** a member on the leave confirmation
- **WHEN** the leave request fails
- **THEN** the confirmation stays open with an error, and the member is still in the space

#### Scenario: Not a member leaves
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to make a member of that couple leave
- **THEN** the request is refused and the couple and its Drives are unchanged
