# web-branding Specification

## Purpose

How the web app shows the You & Me brand: the title font, the logo on the sign-in screen
the hearts background of the full-screen pages shown before the couple's space, and the
app icons.

## Requirements

### Requirement: Title font

The web app SHALL show titles, the together counter and the couple's names in Outfit, and
the rest of the text in Plus Jakarta Sans. Both fonts SHALL be bundled with the app, with
none loaded from another site.

#### Scenario: Story title
- **GIVEN** a member on the Story tab
- **WHEN** the page shows
- **THEN** the "Story" title is in Outfit and the entries' text is in Plus Jakarta Sans

#### Scenario: Offline after install
- **GIVEN** the app installed and opened once
- **WHEN** it opens without a connection
- **THEN** the titles still show in Outfit

### Requirement: Logo on the sign-in screen

The sign-in screen SHALL show the full You & Me logo (the symbol and "You & Me") without
the app icon's box, with a translated text alternative. The white "You & Me" lettering
SHALL stay readable on the light background, and the e-mail field and the buttons SHALL
stay visible without scrolling on a 360 × 640 screen.

#### Scenario: Sign-in opens
- **GIVEN** a signed-out person
- **WHEN** the sign-in screen opens
- **THEN** the full logo shows above the sign-in options, and "You & Me" can be read
  against the background

#### Scenario: Small phone
- **GIVEN** a 360 × 640 screen
- **WHEN** the sign-in screen opens
- **THEN** the logo, the e-mail field and the "Send link" button are visible without
  scrolling

### Requirement: Hearts background

The sign-in screen, the first-access step, onboarding and the full-screen messages shown
before the couple's space (error) SHALL show floating hearts over the whole screen, rising
from the bottom to the top behind the content, in the member's palette. The hearts SHALL NOT
take clicks or focus, and SHALL NOT be read by screen readers. With reduced motion, the
hearts SHALL rest scattered over the screen without moving.

#### Scenario: Background filled
- **GIVEN** a signed-out person on a phone
- **WHEN** the sign-in screen opens
- **THEN** hearts rise across the whole screen, above and below the card

#### Scenario: Reduced motion
- **GIVEN** a device set to reduce motion
- **WHEN** the sign-in screen opens
- **THEN** hearts rest scattered over the background and none of them move

#### Scenario: Not in a couple
- **GIVEN** a signed-in person with no couple
- **WHEN** onboarding opens
- **THEN** it shows over the hearts background

### Requirement: App icons

The web app SHALL use the brand's Web/PWA icons, one variant for each use:
- the installed app icon: the symbol on its rounded square, without the "You & Me" text;
- the Android maskable icon: the opaque maskable symbol;
- the iPhone home screen icon: an opaque symbol;
- the browser tab and the notifications: the transparent symbol.

#### Scenario: Install on Android
- **GIVEN** a person installs the app from Chrome on Android
- **WHEN** the icon appears on the home screen
- **THEN** it shows the symbol filling the launcher's shape, with "You & Me" as its label

#### Scenario: Add to the iPhone home screen
- **GIVEN** a person adds the app to the home screen in Safari
- **WHEN** the icon appears
- **THEN** it shows the symbol on an opaque purple background, with no black corners

#### Scenario: Browser tab
- **GIVEN** the app open in a desktop browser
- **WHEN** the person looks at the tab
- **THEN** the tab shows the transparent symbol

### Requirement: Google button logo
The "Continue with Google" button on the sign-in screen SHALL show the Google "G" logo
before its label.

#### Scenario: Sign-in screen
- **GIVEN** a person on the sign-in screen
- **WHEN** they look at the Google option
- **THEN** the button shows the colored Google "G" followed by "Continue with Google"

### Requirement: Sign-in subtitle
The sign-in screen's subtitle SHALL invite the person in without mentioning another app.

#### Scenario: Sign-in screen
- **GIVEN** a person on the sign-in screen
- **WHEN** they read the subtitle
- **THEN** it reads "Sign in to relive your story together." (or its pt-BR or es version)
  and says nothing about using the same account as an app

### Requirement: Visible badges
Badges and icon tiles drawn with the palette's soft accent SHALL stand out from the white
cards and from the screen background in every palette, while the accent and the body text
on them stay readable (4.5:1).

#### Scenario: Next special date in the blue palette
- **GIVEN** a person whose palette is blue
- **WHEN** the Home shows the next special date card
- **THEN** the calendar tile and the "in N days" pill are clearly set apart from the card
