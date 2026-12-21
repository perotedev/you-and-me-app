## MODIFIED Requirements

### Requirement: Logo on the sign-in screen
The sign-in screen SHALL show the full You & Me logo (the symbol and "You & Me") without the app icon's box, above the sign-in options, with a translated text alternative. The white "You & Me" lettering SHALL stay readable on the light background, and the e-mail field and the buttons SHALL stay visible without scrolling on a 360 × 640 screen.

#### Scenario: Signed out
- **GIVEN** a signed-out person
- **WHEN** the sign-in screen opens
- **THEN** the full logo is shown above "Continue with Google" and the e-mail field, and
  "You & Me" can be read against the background

#### Scenario: Small screen
- **GIVEN** a phone with a 360 × 640 screen
- **WHEN** the sign-in screen opens
- **THEN** the logo, the e-mail field and the "Send link" button are all visible without scrolling

## ADDED Requirements

### Requirement: App icons

The app SHALL use the brand's Web/PWA icons, one variant for each use: the installed app
icon (the symbol on its rounded square, without the "You & Me" text), the Android maskable
icon (the opaque maskable symbol), the iPhone home screen icon (an opaque symbol), and the
transparent symbol for the browser tab and the notifications. The icon pack's original
artwork SHALL be kept in the repository as the source for future exports.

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

### Requirement: Installable app

The app SHALL be served over HTTPS and SHALL be installable on Android and iPhone, with
the You & Me name, icon and theme color, opening without the browser's address bar.
Settings SHALL hold the install help. The app SHALL ask search engines not to index it.

#### Scenario: Install on Android
- **GIVEN** a person opens the app in Chrome on Android
- **WHEN** they choose "Install app" on the install help
- **THEN** You & Me is added to the home screen with its icon and opens full screen

#### Scenario: Install on iPhone
- **GIVEN** a person opens the app in Safari on iPhone
- **WHEN** they open the install help
- **THEN** it shows the steps Share → Add to Home Screen, and after following them You &
  Me opens from the home screen full screen

#### Scenario: Already installed
- **GIVEN** the app is opened from the home screen
- **WHEN** the member opens the install help
- **THEN** it says the app is already installed

### Requirement: Title font

The app SHALL show titles, the together counter and the couple's names in Outfit, and the
rest of the text in Plus Jakarta Sans. Both fonts SHALL be bundled with the app, with none
loaded from another site.

#### Scenario: Story title
- **GIVEN** a member on the Story tab
- **WHEN** the page shows
- **THEN** the "Story" title is in Outfit and the entries' text is in Plus Jakarta Sans

#### Scenario: Offline after install
- **GIVEN** the app installed and opened once
- **WHEN** it opens without a connection
- **THEN** the titles still show in Outfit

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

## REMOVED Requirements

### Requirement: App icon
**Reason**: The iOS icon, the Android adaptive icon and the splash screen belonged to the Expo app, which is deleted.
**Migration**: The web icons and the icon pack source are covered by "App icons" in this capability.
