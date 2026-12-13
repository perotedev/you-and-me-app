## MODIFIED Requirements

### Requirement: Session lifetime and sign-out
A signed-in session SHALL survive closing and reopening the app and SHALL renew itself while the app is in use. Every screen a signed-in person can reach SHALL offer "Sign out". Signing out SHALL ask for confirmation once, saying that unsaved changes on the screen are lost; after confirming, it MUST end the session on that device even if a form is unsaved or a save is still running, and cancelling MUST leave the screen as it was.

#### Scenario: Reopening the app
- **GIVEN** a signed-in person
- **WHEN** they close the app completely and open it again
- **THEN** it opens signed in, without asking for credentials

#### Scenario: Signing out
- **GIVEN** a signed-in person
- **WHEN** they choose "Sign out" in Settings and confirm
- **THEN** the app returns to the sign-in screen, and reopening it still shows the sign-in screen

#### Scenario: Signing out from any screen
- **GIVEN** a signed-in person on the name step, in onboarding, on an invite link, on home, in the story or in one of its forms
- **WHEN** they choose "Sign out" and confirm
- **THEN** the app returns to the sign-in screen

#### Scenario: Unsaved changes are lost
- **GIVEN** a person halfway through a new chapter whose form is not saved
- **WHEN** they choose "Sign out" and confirm
- **THEN** they are signed out and the chapter is not created

#### Scenario: Cancelling sign-out
- **GIVEN** a person with a half-filled form
- **WHEN** they choose "Sign out" and then cancel
- **THEN** they stay signed in on the same screen with what they typed
