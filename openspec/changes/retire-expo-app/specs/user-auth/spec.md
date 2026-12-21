## MODIFIED Requirements

### Requirement: Sign-in with an e-mail link
The app SHALL sign a person in with only their e-mail address: it sends an e-mail with a sign-in link and a 6-digit code, and either one signs them in. An address with no account MUST get an account created on first use. The app MUST give the same answer for any valid address, so it never reveals whether an address has an account. A link or code MUST work only once and only for 1 hour, and a new e-mail MAY be requested after 60 seconds.

#### Scenario: Existing account by link
- **GIVEN** a person with an account, on the sign-in screen of the app
- **WHEN** they enter their e-mail and open the link from the e-mail in the same browser
- **THEN** the app opens signed in on the Home

#### Scenario: New address creates the account
- **GIVEN** an e-mail address with no account
- **WHEN** the person enters it and opens the link from the e-mail
- **THEN** an account is created for that address and the app opens signed in

#### Scenario: Code typed on the app's device
- **GIVEN** a person who asked for a sign-in e-mail in the installed app on their phone but reads e-mail on a computer
- **WHEN** they type the 6-digit code from the e-mail into the app
- **THEN** the app opens signed in

#### Scenario: Invalid e-mail
- **GIVEN** the sign-in screen
- **WHEN** the person submits something that is not a valid e-mail address
- **THEN** the app says the address is invalid, in the active language, and sends nothing

#### Scenario: Expired or used link or code
- **GIVEN** a link or code that is older than 1 hour or was already used
- **WHEN** the person opens the link or types the code
- **THEN** the app says it is no longer valid and offers to go back and send a new e-mail

#### Scenario: Wrong code
- **GIVEN** a person waiting for a code
- **WHEN** they type a code that does not match
- **THEN** the app says the code is not valid and they stay signed out

#### Scenario: Same answer for every address
- **GIVEN** one address with an account and one without
- **WHEN** someone asks for a sign-in e-mail for each
- **THEN** the app shows the same "check your inbox" message for both

### Requirement: Sign-in with Google
The app SHALL let a person sign in with their Google account through the browser's redirect to Google, requesting only the profile and e-mail scopes. The first Google sign-in creates the account with no separate confirmation step.

#### Scenario: First Google sign-in
- **GIVEN** a signed-out person in the app on a phone or a computer
- **WHEN** they choose "Continue with Google" and approve in the Google page
- **THEN** they return to the app signed in, and an account with their Google name and e-mail exists

#### Scenario: Cancelled Google sign-in
- **GIVEN** the Google page is open
- **WHEN** the person cancels without approving
- **THEN** they return to the sign-in screen still signed out

#### Scenario: Only basic scopes
- **GIVEN** the Google consent page opened by the app
- **WHEN** the person reads what the app asks for
- **THEN** it asks only for name, e-mail and profile picture, not for Drive or other data

### Requirement: Access by sign-in state
Signed-out people SHALL only reach the sign-in screens (e-mail, code, and the return from a sign-in link or from Google). Signed-in people SHALL NOT see the sign-in screens. Nothing private to an account MUST be reachable without signing in.

#### Scenario: Signed-out person opens a private screen
- **GIVEN** a signed-out person
- **WHEN** they open the app or a link to the Home, a moment or Settings
- **THEN** the sign-in screen is shown instead and nothing of the couple is loaded

#### Scenario: Signed-in person opens the sign-in screen
- **GIVEN** a signed-in person
- **WHEN** they open a link to the sign-in screen
- **THEN** the screen for their state is shown instead: the first-access step, onboarding
  or the Home

#### Scenario: Language before signing in
- **GIVEN** a signed-out person who chose Spanish earlier on that device
- **WHEN** they open the sign-in screen
- **THEN** it is in Spanish; with no earlier choice it follows the browser's language

## ADDED Requirements

### Requirement: Session and sign-out
A signed-in session SHALL survive closing and reopening the app on that device and SHALL renew itself while the app is in use. "Sign out" SHALL be in the account section of Settings, and on the first-access step and onboarding. Signing out SHALL end the session on that device at once, turn off that device's notifications and clear a kept invite code, and SHALL show the sign-in screen.

#### Scenario: Reopening the app
- **GIVEN** a signed-in person
- **WHEN** they close the app completely and open it again
- **THEN** it opens signed in, without asking for credentials

#### Scenario: Signing out
- **GIVEN** a signed-in member with notifications on for this device
- **WHEN** they choose "Sign out" in Settings
- **THEN** the app returns to the sign-in screen, this device no longer receives
  notifications, and reopening the app still shows the sign-in screen

#### Scenario: Signing out before joining a space
- **GIVEN** a signed-in person on the first-access step or onboarding
- **WHEN** they choose "Sign out" there
- **THEN** the app returns to the sign-in screen

#### Scenario: Unsaved form
- **GIVEN** a member halfway through a new chapter whose form is not saved
- **WHEN** they leave it for the Settings tab and choose "Sign out"
- **THEN** they are signed out and the chapter is not created

## REMOVED Requirements

### Requirement: Session lifetime and sign-out
**Reason**: Signing out asked for a confirmation because a form could be open behind Settings in the Expo app. In the web app, Settings is a tab, and leaving a form for it already leaves the form, so signing out happens at once.
**Migration**: See "Session and sign-out" in this capability.
