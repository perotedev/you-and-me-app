# app-branding Specification

## Purpose

The You & Me brand in the app: the installable app's icons and favicon, the title font, the
hearts background, the logo and subtitle on the sign-in screen, and the icon pack kept in the
repository as their source.

## Requirements

### Requirement: App icon
The app SHALL use the You & Me symbol (the folder with the heart, without the "You & Me" text) as its icon on iOS, as an adaptive icon on Android (separate foreground and background layers), and as the favicon and installable icons on web. The splash screen SHALL show the same symbol on the brand background. The pack's original artwork, with every exported size and platform, SHALL be kept in the repository as the source for future exports.

#### Scenario: Phone home screen
- **GIVEN** a build of the app installed on a phone
- **WHEN** the person looks at the home screen
- **THEN** the app's icon is the You & Me symbol, not a placeholder

#### Scenario: Browser tab
- **GIVEN** the app open on web
- **WHEN** the person looks at the browser tab
- **THEN** the tab shows the You & Me symbol

#### Scenario: Starting the app
- **GIVEN** a phone opening the app
- **WHEN** the splash screen is shown
- **THEN** it shows the You & Me symbol, not Expo's placeholder

### Requirement: Logo on the sign-in screen
The sign-in screen SHALL show the full You & Me logo (symbol and text) above the sign-in options, with a translated accessible description, sized so the e-mail field and the sign-in buttons stay visible without scrolling on a 360 by 640 point screen.

#### Scenario: Signed out
- **GIVEN** a signed-out person
- **WHEN** the sign-in screen opens
- **THEN** the full logo is shown above "Continue with Google" and the e-mail field

#### Scenario: Small screen
- **GIVEN** a phone with a 360 by 640 point screen
- **WHEN** the sign-in screen opens
- **THEN** the logo, the e-mail field and the "Send link" button are all visible without scrolling
