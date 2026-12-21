## MODIFIED Requirements

### Requirement: Together hero on the Home

The Home SHALL show the couple's names and photos (next requirement), how long the couple
has been together as years, months and days, and a clock of the hours, minutes and seconds
that keeps running. The counter SHALL count from the space's counter start (next
requirement): the "Together since" date by default, or the start of the chapter chosen in
Settings. Below the hero, the Home SHALL show the "Today" card of the couple's
celebrations, which lists the next special dates with how many days are left. Dates SHALL
be shown in the member's language. While a photo loads, its place SHALL show a skeleton.

#### Scenario: Together counter
- **GIVEN** a couple together since 18 November 2025, counting from "Together since"
- **WHEN** a member opens the Home on 18 December 2026
- **THEN** the hero shows 1 year, 1 month and 0 days together, and the clock keeps counting

#### Scenario: Next special date
- **GIVEN** a couple whose next celebration is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the Today card lists the mesversário and "in 5 days", and there is no separate
  "Next date" card

#### Scenario: No chapters yet
- **GIVEN** a couple together since 10 March 2021, without chapters
- **WHEN** a member opens the Home
- **THEN** the hero shows both photos and the counter from 10 March 2021

#### Scenario: Counting from a chapter
- **GIVEN** a couple together since 10 March 2021 who chose their "engaged" chapter, which
  starts on 5 May 2024, in Settings
- **WHEN** a member opens the Home
- **THEN** the counter counts from 5 May 2024

### Requirement: Settings

The Settings tab SHALL start with the member's profile and SHALL let the member change
their name, profile photo, language, appearance and celebration reminders (monthiversary,
e-mail and notifications on this device, with the test notification), edit the space's
name and "Together since" date, see and change where photos are kept (storage), leave the
couple, and delete their account, with the same rules as the app. It SHALL hold the
install help and sign-out. It SHALL NOT have a "Coming soon to the web" list.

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
- **THEN** there is no "Coming soon to the web" section, and the Celebrations section has
  "Notifications on this device" with the test notification, and no separate
  "Notifications" card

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


## ADDED Requirements

### Requirement: Celebrations page

The web app SHALL have a Celebrations page, with the couple's celebrations as the
`couple-celebrations` capability describes them. It SHALL open from the Today card's "See
all" link and from a celebration notification, and SHALL go back to where the member came
from, or to the Home when opened from a notification. Its rows SHALL open their entry, the
Story or the Gallery as the Today card's rows do. While a photo loads, its place SHALL show
a skeleton. A signed-out visitor SHALL be sent to sign-in.

#### Scenario: See all
- **GIVEN** a member on the Home with the Today card
- **WHEN** they choose "See all"
- **THEN** the Celebrations page lists the next twelve months grouped by month, and going
  back returns to the Home

#### Scenario: From a notification
- **GIVEN** a celebration notification on the member's device
- **WHEN** they tap it
- **THEN** the web app opens on the Celebrations page

#### Scenario: Signed out
- **GIVEN** a signed-out visitor
- **WHEN** they open the Celebrations page's address
- **THEN** they are sent to sign-in and see no celebrations
