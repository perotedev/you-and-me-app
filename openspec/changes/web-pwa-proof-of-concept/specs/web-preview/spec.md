# Spec Delta

## Purpose

An installable web preview of You & Me, on the same accounts and data as the app, so the
couple can try the web look and the phone behavior (install, sign-in, photo metadata)
before deciding to move the app to the web.

## ADDED Requirements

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

The Home SHALL show both members' profile photos, how long the couple has been together
since the start of their first chapter as years, months and days, a clock of the hours,
minutes and seconds that keeps running, and the next special date with how many days are
left. Dates SHALL be shown in the member's language. While a photo loads, its place SHALL
show a skeleton.

#### Scenario: Together counter
- **GIVEN** a couple whose first chapter began on 18 November 2025
- **WHEN** a member opens the Home on 18 December 2026
- **THEN** the hero shows 1 year, 1 month and 0 days together, and the clock keeps counting

#### Scenario: Next special date
- **GIVEN** a couple whose next celebration is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the hero shows the mesversário and "in 5 days"

#### Scenario: No chapters yet
- **GIVEN** a couple without chapters
- **WHEN** a member opens the Home
- **THEN** the hero shows both photos and asks them to add their first chapter in the app, without a counter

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

The preview SHALL let a member pick one or more photos and SHALL show, for each, whether its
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
