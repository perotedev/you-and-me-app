# web-preview Specification

## Purpose

An installable web preview of You & Me, on the same accounts and data as the app, so the
couple can try the web look and the phone behavior (install, sign-in, photo metadata)
before deciding to move the app to the web.

## Requirements

### Requirement: Installable web preview

The preview SHALL be served over HTTPS and SHALL be installable as an app on Android and
iPhone, with the You & Me name, icon and theme color, opening without the browser's address
bar. It SHALL open in the member's language (en, pt-BR or es, falling back to en) and SHALL
ask search engines not to index it.

#### Scenario: Install on Android
- **GIVEN** a person opens the preview in Chrome on Android
- **WHEN** they choose "Install app" on the install help
- **THEN** You & Me is added to the home screen with its icon and opens full screen

#### Scenario: Install on iPhone
- **GIVEN** a person opens the preview in Safari on iPhone
- **WHEN** they open the install help
- **THEN** it shows the steps Share → Add to Home Screen, and after following them You & Me opens from the home screen full screen

#### Scenario: Already installed
- **GIVEN** the preview is opened from the home screen
- **WHEN** the member opens the install help
- **THEN** it says the app is already installed

### Requirement: Sign-in with the app's accounts

The preview SHALL let a person sign in with an e-mail code or with Google, using the same
accounts as the app, and SHALL keep them signed in on that device until they sign out. A
person who is not a member of a couple SHALL see a message to finish setting up in the app.

#### Scenario: Sign in with an e-mail code
- **GIVEN** a person with an account
- **WHEN** they enter their e-mail, then the code they received
- **THEN** they are signed in and see the Home

#### Scenario: Sign in with Google
- **GIVEN** a person whose account uses Google
- **WHEN** they choose "Continue with Google" and pick their Google account
- **THEN** they come back to the preview signed in

#### Scenario: Wrong code
- **GIVEN** a person who entered an expired or wrong code
- **WHEN** they submit it
- **THEN** they see an error in their language and stay signed out

#### Scenario: Not in a couple
- **GIVEN** a signed-in person who is not a member of any couple
- **WHEN** the preview loads
- **THEN** it shows a message to create or join a space in the app, and no couple data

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

### Requirement: Couple names and photos on the Home

The Home SHALL show two round photos, one per member: the profile photo, else the member's
initial when there is no photo or it cannot load, else an empty placeholder while the
partner has not joined. Above the counter it SHALL show both names joined by a heart in the
member's palette color.

#### Scenario: Names and photos
- **GIVEN** Bruna, who has a profile photo, and Paulo, who has none
- **WHEN** Bruna opens the Home in the rose palette
- **THEN** it shows Bruna's photo and a "P" avatar, and "Bruna ♥ Paulo" with a rose heart

#### Scenario: Partner not joined yet
- **GIVEN** a couple whose partner has not joined
- **WHEN** the member opens the Home
- **THEN** it still shows two photos, the second an empty placeholder, and the couple's name

### Requirement: Read-only Story

The preview SHALL show the couple's Story as in the app: chapters newest first, the
milestones and moments inside each by date, and the entries before the first chapter
last, with each moment's first photo as a thumbnail. It SHALL NOT offer adding, editing or
deleting anything.

#### Scenario: Story matches the app
- **GIVEN** a couple with chapters, milestones and moments
- **WHEN** a member opens the Story in the preview
- **THEN** it shows the same chapters and entries in the same order as the app's Story tab

#### Scenario: Nothing to edit
- **GIVEN** a member on the Story in the preview
- **WHEN** they look for a way to change an entry
- **THEN** there is none, and the page says that changes are made in the app

### Requirement: Read-only gallery

The Photos tab SHALL show the couple's photos as in the app's gallery, newest first, loading
more as the member scrolls, with a skeleton while each thumbnail loads. It SHALL NOT offer
adding or deleting photos.

#### Scenario: Gallery order
- **GIVEN** a couple with photos in several moments and milestones
- **WHEN** a member opens the Photos tab
- **THEN** it shows the same photos in the same order as the app's Gallery tab

#### Scenario: More photos on scroll
- **GIVEN** a couple with more photos than one page
- **WHEN** the member scrolls to the end of the grid
- **THEN** the next photos load below

#### Scenario: No photos
- **GIVEN** a couple without photos
- **WHEN** a member opens the Photos tab
- **THEN** it says there are no photos yet and that photos are added in the app

### Requirement: Photo viewer

Tapping a photo on the Home, the Story or the gallery SHALL open it full size over the page,
with the other photos of the same list reachable by swipe, arrow keys or buttons, and SHALL
close with a close button or Esc. While the full photo loads, its thumbnail SHALL stay
visible with a skeleton. It SHALL show where the photo belongs (moment or milestone with
its date and description, the chapter, the day taken) and SHALL offer sharing the photo.

#### Scenario: Open a photo
- **GIVEN** a member on the gallery
- **WHEN** they tap a photo
- **THEN** it opens full size, and closing returns to the same place in the gallery

#### Scenario: Next photo
- **GIVEN** a photo open in the viewer from a Story moment with three photos
- **WHEN** the member swipes left
- **THEN** the next photo of that list is shown

#### Scenario: Photo info
- **GIVEN** a photo of the moment "Beach week" in the chapter "Dating", taken on 3 June 2024
- **WHEN** the member opens it in the viewer
- **THEN** it shows "Beach week" with its dates and description, the chapter "Dating" and "Taken on 3 June 2024"

#### Scenario: Share a photo
- **GIVEN** a photo open in the viewer on a phone
- **WHEN** the member taps Share
- **THEN** the phone's share sheet opens with the photo, or the photo is downloaded where the browser cannot share files

#### Scenario: Drive photo not available
- **GIVEN** a photo kept in Google Drive whose connection was removed
- **WHEN** the member opens it
- **THEN** the viewer says the photo is not available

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

### Requirement: Only the couple's own data

The preview SHALL show only the signed-in member's own couple, through the same access
rules as the app, and SHALL show nothing from a couple the person does not belong to.

#### Scenario: Signed out
- **GIVEN** a person who is not signed in
- **WHEN** they open the Home or Story address directly
- **THEN** they are sent to sign-in and no couple data is loaded

#### Scenario: Another couple
- **GIVEN** two couples who both use the preview
- **WHEN** a member of the first couple opens the Home and the Story
- **THEN** every photo, name and entry shown belongs to the first couple

### Requirement: Counter start in Settings

Settings SHALL keep the member's profile as its first section, and SHALL have a "Home
counter" section where a member chooses what the Home counter
counts from: "Together since", shown with its date, or one of the couple's chapters, each
shown with its name and start date. "Together since" SHALL be chosen until a member picks a
chapter. The choice SHALL belong to the space, so both members see the same counter. When
the chosen chapter is deleted, the counter SHALL count from "Together since" again; when
its start date changes, the counter SHALL follow it.

#### Scenario: Choose a chapter
- **GIVEN** a member in Settings of a couple with a "dating" chapter from 2019-06-01
- **WHEN** they choose that chapter in "Home counter"
- **THEN** the Home counter of both members counts from 2019-06-01

#### Scenario: Back to "Together since"
- **GIVEN** a couple counting from a chapter
- **WHEN** a member chooses "Together since"
- **THEN** the counter counts from the space's start date again

#### Scenario: Chosen chapter deleted
- **GIVEN** a couple counting from their "engaged" chapter
- **WHEN** a member deletes that chapter
- **THEN** the counter counts from "Together since" and Settings shows it chosen

#### Scenario: Chapter of another couple
- **GIVEN** a member of one couple
- **WHEN** they try to set the counter start to a chapter of another couple
- **THEN** the request is refused and nothing changes

#### Scenario: Not a member
- **GIVEN** a signed-in person who is not a member of the couple
- **WHEN** they try to set the couple's counter start
- **THEN** the request is refused and nothing changes

### Requirement: Storage in Settings

The Settings tab SHALL have a "Storage" section after "Our space". It SHALL say where each
member's new photos go, following the destination rule of `couple-storage`, and SHALL show
the space the couple's photos use in the app's storage against its quota, as text and a
bar, with or without Drives connected. It SHALL list the member's own Google Drive and the
partner's, each as connected or not. While the status or the usage is loading, the section
SHALL show placeholders, not a wrong value. A member with no Drive of their own SHALL be
able to connect it, even when the partner has one: the web app SHALL show the app's notice
first, then open Google's consent page in a new tab, say to finish there and come back,
and read the status again when the tab comes back to the front. A member SHALL see
"Disconnect Google Drive" only for their own Drive, which SHALL ask for confirmation. The
partner's Drive SHALL be shown without actions. The web SHALL NOT ask Google for any other
scope. Failures SHALL show the app's error texts and change nothing.

#### Scenario: App storage
- **GIVEN** a couple with no Drive connected that uses 12 MB of the app's storage
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage, shows
  "12 MB of 50 MB used with photos" with a matching bar, and offers "Connect Google Drive"

#### Scenario: Connect from the web
- **GIVEN** Ana in Settings with no Drive of her own
- **WHEN** she chooses "Connect Google Drive", reads the notice and continues
- **THEN** Google's consent page opens in a new tab and the section says to finish there
  and come back
- **AND** after she allows access and returns to the tab, the section says her photos go
  to her Google Drive and offers "Disconnect Google Drive"

#### Scenario: Consent cancelled
- **GIVEN** Ana sent to Google's consent page from the web
- **WHEN** she cancels there and returns to the tab
- **THEN** the section is unchanged and still offers her "Connect Google Drive"

#### Scenario: Partner's Drive
- **GIVEN** a couple whose Drive Ana connected, and Bia has none
- **WHEN** Bia opens Settings
- **THEN** the section says both members' photos go to Ana's Google Drive, shows Ana's
  Drive without actions, and offers Bia "Connect Google Drive" for her own

#### Scenario: Both Drives
- **GIVEN** Ana and Bia both connected their own Drive
- **WHEN** Ana opens Settings
- **THEN** the section says her photos go to her Google Drive and Bia's to Bia's, offers
  "Disconnect Google Drive" for Ana's Drive only, and shows Bia's Drive without actions

#### Scenario: Disconnect from the web
- **GIVEN** Ana, who connected her own Drive, and Bia with none
- **WHEN** she chooses "Disconnect Google Drive" and confirms
- **THEN** the section says the app's storage again and new photos go there
- **AND** Esc or Cancel in the confirmation changes nothing

#### Scenario: A Drive connected meanwhile
- **GIVEN** Ana and Bia both in Settings with no Drive connected
- **WHEN** Ana connects her Drive and Bia then connects hers
- **THEN** both Drives stay connected, and each member's new photos go to their own Drive

#### Scenario: Partner's Google account
- **GIVEN** Ana connected her Google account
- **WHEN** Bia connects from the web and allows access with that same Google account
- **THEN** Bia's section shows no Drive of her own and Ana's stays connected

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks for Ana and Bia's usage or Drive status
- **THEN** he gets neither, and connecting or disconnecting a Drive acts only on his own
  Drive in his own couple, so Ana and Bia's storage is unchanged

### Requirement: Drive space in Settings

For each connected Google Drive of the couple, the Settings storage section SHALL show that
Drive's space as a sentence and a bar: the used space against the Google account's limit,
or only the used space when the account has no limit. It SHALL name whose Drive it is
("your Google Drive" or the partner's name) and SHALL say that the space is shared by the
whole Google account. Both members SHALL see every connected Drive's space. While it loads
the section SHALL show a placeholder; when a Drive's space cannot be read, that Drive's bar
SHALL NOT be shown and the rest of the section SHALL stay as it is. The space SHALL be read
through the server with each connection's existing access; no token SHALL reach the device
and no other Google scope SHALL be asked for.

#### Scenario: Drive with a limit
- **GIVEN** only Ana's Drive is connected, with 3.2 GB used of 15 GB
- **WHEN** Ana opens Settings
- **THEN** the storage section shows "Your Google Drive: 3.2 GB of 15 GB used" with a
  matching bar, says the space is shared by the whole Google account, and still shows the
  app's storage bar

#### Scenario: Two Drives
- **GIVEN** Ana's Drive uses 3.2 GB of 15 GB and Bia's uses 40 GB of 100 GB
- **WHEN** Ana opens Settings
- **THEN** she sees "Your Google Drive: 3.2 GB of 15 GB used" and "Google Drive of Bia:
  40 GB of 100 GB used", each with a matching bar

#### Scenario: Partner sees it
- **GIVEN** only Ana's Drive is connected, with 3.2 GB used of 15 GB
- **WHEN** Bia opens Settings
- **THEN** she sees "Google Drive of Ana: 3.2 GB of 15 GB used" with the bar

#### Scenario: No limit
- **GIVEN** a connected Google account whose storage has no limit
- **WHEN** a member opens Settings
- **THEN** that Drive's used space is shown without a bar

#### Scenario: No Drive
- **GIVEN** a couple with no Drive connected
- **WHEN** a member opens Settings
- **THEN** no Drive space is shown and nothing is asked of Google

#### Scenario: Access revoked
- **GIVEN** Ana removed the app's access in her Google account
- **WHEN** a member opens Settings
- **THEN** no bar is shown for Ana's Drive, her connection is marked disconnected, and
  the section reflects the new destinations after it reads the status again

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks the server for Drive space
- **THEN** he gets only his own couple's Drives, never Ana and Bia's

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
