## MODIFIED Requirements

### Requirement: Settings

The Settings tab SHALL start with the member's profile and SHALL let the member change
their name, profile photo, language, appearance and celebration reminders (monthiversary
and e-mail), edit the space's name and "Together since" date, see and change where photos are kept
(storage), and delete their account, with the same rules as the app. It SHALL hold the
install help, the push test and sign-out, and SHALL list what is not on the web yet:
leaving the couple and reminders on the device.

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
- **THEN** "Coming soon to the web" lists leaving the couple and reminders on the device,
  and not Google Drive

## ADDED Requirements

### Requirement: Storage in Settings

The Settings tab SHALL have a "Storage" section after "Our space". It SHALL say where new
photos go (the app's storage, the member's own Google Drive, or the partner's Google Drive
by name) and SHALL show the space the couple's photos use in the app's storage against its
quota, as text and a bar, with or without a Drive connected. While the status or the usage
is loading, the section SHALL show placeholders, not a wrong value. When no Drive is
connected, any member SHALL be able to connect their own: the web app SHALL show the app's
notice first, then open Google's consent page in a new tab, say to finish there and come
back, and read the status again when the tab comes back to the front. Only the member who
connected the Drive SHALL see "Disconnect Google Drive", which SHALL ask for confirmation.
The rules of connecting and disconnecting are those of `couple-storage`; the web SHALL
NOT ask Google for any other scope. Failures SHALL show the app's error texts and change
nothing.

#### Scenario: App storage
- **GIVEN** a couple with no Drive connected that uses 12 MB of the app's storage
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage, shows
  "12 MB of 50 MB used with photos" with a matching bar, and offers "Connect Google Drive"

#### Scenario: Connect from the web
- **GIVEN** Ana in Settings with no Drive connected
- **WHEN** she chooses "Connect Google Drive", reads the notice and continues
- **THEN** Google's consent page opens in a new tab and the section says to finish there
  and come back
- **AND** after she allows access and returns to the tab, the section says photos are
  kept in her Google Drive and offers "Disconnect Google Drive"

#### Scenario: Consent cancelled
- **GIVEN** Ana sent to Google's consent page from the web
- **WHEN** she cancels there and returns to the tab
- **THEN** the section still says the app's storage and offers "Connect Google Drive"

#### Scenario: Partner's Drive
- **GIVEN** a couple whose Drive Ana connected
- **WHEN** Bia opens Settings
- **THEN** the section says photos are kept in Ana's Google Drive, and Bia sees neither
  "Connect Google Drive" nor "Disconnect Google Drive"

#### Scenario: Disconnect from the web
- **GIVEN** Ana, who connected the couple's Drive
- **WHEN** she chooses "Disconnect Google Drive" and confirms
- **THEN** the section says the app's storage again and new photos go there
- **AND** Esc or Cancel in the confirmation changes nothing

#### Scenario: A Drive connected meanwhile
- **GIVEN** Ana and Bia both in Settings with no Drive connected
- **WHEN** Ana connects her Drive and Bia then tries to connect hers
- **THEN** Bia sees that a Google Drive is already connected to the space, and Ana's
  stays connected

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks for Ana and Bia's usage or Drive status
- **THEN** he gets neither, and connecting or disconnecting a Drive acts only on his own
  couple, so Ana and Bia's storage is unchanged
