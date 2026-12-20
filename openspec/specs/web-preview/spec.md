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
has been together as years, months and days, a clock of the hours, minutes and seconds
that keeps running, and the next special date with how many days are left. The counter
SHALL count from the space's counter start (next requirement): the "Together since" date by
default, or the start of the chapter chosen in Settings. Dates SHALL be shown in the
member's language. While a photo loads, its place SHALL show a skeleton.

#### Scenario: Together counter
- **GIVEN** a couple together since 18 November 2025, counting from "Together since"
- **WHEN** a member opens the Home on 18 December 2026
- **THEN** the hero shows 1 year, 1 month and 0 days together, and the clock keeps counting

#### Scenario: Next special date
- **GIVEN** a couple whose next celebration is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the hero shows the mesversário and "in 5 days"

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

### Requirement: Photo check

In Settings, the preview SHALL let a member pick one or more photos and SHALL show, for each, whether its
date taken and its location are present, with the date in the member's language. It SHALL
read them in the browser only: it SHALL NOT upload, store or send the photos or their
metadata, and SHALL NOT show coordinates.

#### Scenario: Photo with date and location
- **GIVEN** a photo that has its date and location
- **WHEN** the member picks it in the photo check
- **THEN** it shows the date taken and "location: present"

#### Scenario: Metadata removed by the phone
- **GIVEN** a photo whose location was removed when it was picked
- **WHEN** the member picks it
- **THEN** it shows "location: missing" and the date if one is left

#### Scenario: Nothing leaves the device
- **GIVEN** the member picks photos in the photo check
- **WHEN** the check runs
- **THEN** no request carries the photos or their metadata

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
their name, language, appearance and celebration reminders (monthiversary and e-mail),
edit the space's name and "Together since" date, and delete their account, with the same
rules as the app. It SHALL hold the install help, the push test, the photo check and
sign-out, and SHALL list what is not on the web yet: profile photo, leaving the couple,
Google Drive and reminders on the device.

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
