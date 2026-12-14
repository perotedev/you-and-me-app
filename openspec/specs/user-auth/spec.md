# user-auth Specification

## Purpose

Let each partner have their own account, created and used with an e-mail link or with
Google, so every later feature knows who is acting.

## Requirements

### Requirement: Sign-in with an e-mail link
The app SHALL sign a person in with only their e-mail address: it sends an e-mail with a sign-in link and a 6-digit code, and either one signs them in. An address with no account MUST get an account created on first use. The app MUST give the same answer for any valid address, so it never reveals whether an address has an account. A link or code MUST work only once and only for 1 hour, and a new e-mail MAY be requested after 60 seconds.

#### Scenario: Existing account by link
- **GIVEN** a person with an account, on the sign-in screen of the app on their phone
- **WHEN** they enter their e-mail and open the link from the e-mail on the same phone
- **THEN** the app opens signed in on the home screen

#### Scenario: New address creates the account
- **GIVEN** an e-mail address with no account
- **WHEN** the person enters it and opens the link from the e-mail
- **THEN** an account is created for that address and the app opens signed in

#### Scenario: Code typed on the app's device
- **GIVEN** a person who asked for a sign-in e-mail in the app on their phone but reads e-mail on a computer
- **WHEN** they type the 6-digit code from the e-mail into the app
- **THEN** the app opens signed in

#### Scenario: Invalid e-mail
- **GIVEN** the sign-in screen
- **WHEN** the person submits something that is not a valid e-mail address
- **THEN** the app says the address is invalid, in the active language, and sends nothing

#### Scenario: Expired or used link or code
- **GIVEN** a link or code that is older than 1 hour or was already used
- **WHEN** the person opens the link or types the code
- **THEN** the app says it is no longer valid and offers to send a new e-mail

#### Scenario: Wrong code
- **GIVEN** a person waiting for a code
- **WHEN** they type a code that does not match
- **THEN** the app says the code is not valid and they stay signed out

#### Scenario: Same answer for every address
- **GIVEN** one address with an account and one without
- **WHEN** someone asks for a sign-in e-mail for each
- **THEN** the app shows the same "check your inbox" message for both

### Requirement: Name on first sign-in
After signing in, a person whose account has no name or no gender SHALL see the first-access step before reaching any other screen. The step asks for the name (1 to 80 characters, filled in when already known) and the gender ("Male", "Female" or "Other"), and both are required. A person whose account already has both MUST NOT see this step.

#### Scenario: First e-mail sign-in
- **GIVEN** a person signs in by e-mail link for the first time
- **WHEN** sign-in completes
- **THEN** the app asks for their name and gender, and after they enter both the home screen opens

#### Scenario: Name already known
- **GIVEN** a person signs in with a Google account that has a name, or an e-mail account that already has one, and their gender is already chosen
- **WHEN** sign-in completes
- **THEN** the home screen opens directly

#### Scenario: Empty name
- **GIVEN** the first-access step
- **WHEN** the person submits an empty name or one longer than 80 characters
- **THEN** the app says what is wrong and stays on the step

#### Scenario: Google account without a gender
- **GIVEN** a person signs in with Google for the first time
- **WHEN** sign-in completes
- **THEN** the step shows their Google name already filled in and asks for their gender

#### Scenario: No gender chosen
- **GIVEN** the first-access step with a valid name
- **WHEN** the person submits without choosing a gender
- **THEN** the app asks them to choose one and stays on the step

#### Scenario: Existing account without a gender
- **GIVEN** a person who already has a name and a couple but never chose a gender
- **WHEN** they open the app signed in
- **THEN** they see the step once, and after choosing they return to their space

### Requirement: Sign-in with Google
The app SHALL let a person sign in with their Google account through the browser, on Android and iPhone (including Expo Go) and on web, requesting only the profile and e-mail scopes. The first Google sign-in creates the account with no separate confirmation step.

#### Scenario: First Google sign-in
- **GIVEN** a signed-out person on a phone or in the browser
- **WHEN** they choose "Continue with Google" and approve in the Google page
- **THEN** they return to the app signed in, and an account with their Google name and e-mail exists

#### Scenario: Cancelled Google sign-in
- **GIVEN** the Google page is open
- **WHEN** the person closes it without approving
- **THEN** they return to the sign-in screen still signed out, with no error shown

#### Scenario: Only basic scopes
- **GIVEN** the Google consent page opened by the app
- **WHEN** the person reads what the app asks for
- **THEN** it asks only for name, e-mail and profile picture, not for Drive or other data

### Requirement: Session lifetime and sign-out
A signed-in session SHALL survive closing and reopening the app and SHALL renew itself while the app is in use. "Sign out" SHALL be in Settings, and every signed-in screen SHALL lead to Settings. Signing out SHALL ask for confirmation once, saying that unsaved changes on the screen are lost; after confirming, it MUST end the session on that device even if a form is unsaved or a save is still running, and cancelling MUST leave the screen as it was.

#### Scenario: Reopening the app
- **GIVEN** a signed-in person
- **WHEN** they close the app completely and open it again
- **THEN** it opens signed in, without asking for credentials

#### Scenario: Signing out
- **GIVEN** a signed-in person
- **WHEN** they choose "Sign out" in Settings and confirm
- **THEN** the app returns to the sign-in screen, and reopening it still shows the sign-in screen

#### Scenario: Signing out from any screen
- **GIVEN** a signed-in person on the first-access step, in onboarding, on home, in the story, in the moments or in one of their forms
- **WHEN** they go to Settings, choose "Sign out" and confirm
- **THEN** the app returns to the sign-in screen

#### Scenario: Stuck before joining a space
- **GIVEN** a signed-in person on the "create or join a space" screen who does not want to do either
- **WHEN** they choose "Settings" there, then "Sign out", and confirm
- **THEN** the app returns to the sign-in screen

#### Scenario: Unsaved changes are lost
- **GIVEN** a person halfway through a new chapter whose form is not saved
- **WHEN** they leave it for Settings, choose "Sign out" and confirm
- **THEN** they are signed out and the chapter is not created

#### Scenario: Cancelling sign-out
- **GIVEN** a signed-in person in Settings
- **WHEN** they choose "Sign out" and then cancel
- **THEN** they stay signed in, in Settings

### Requirement: Access by sign-in state
Signed-out people SHALL only reach the sign-in screens (e-mail, code) and language Settings. Signed-in people SHALL NOT see the sign-in screens. Nothing private to an account MUST be reachable without signing in.

#### Scenario: Signed-out person opens a private screen
- **GIVEN** a signed-out person
- **WHEN** they open the app or a link to the home screen
- **THEN** the sign-in screen is shown instead

#### Scenario: Signed-in person opens the sign-in screen
- **GIVEN** a signed-in person
- **WHEN** they open a link to the sign-in screen
- **THEN** the home screen is shown instead

#### Scenario: Language before signing in
- **GIVEN** a signed-out person
- **WHEN** they open Settings from the sign-in screen
- **THEN** they can change the app language, and the sign-in screen follows it

### Requirement: Deleting the account
A signed-in person SHALL be able to delete their own account from Settings. Before deleting, the app MUST show what will be deleted and MUST enable the delete button only after the person types the confirmation word of the active language (`DELETE` in en, `EXCLUIR` in pt-BR, `ELIMINAR` in es), ignoring case and surrounding spaces. Deletion MUST remove at once the account, the profile and the profile photo files. When the person is the last member of their couple space, the space and everything in it (rows and files) MUST be deleted at once, with no restore window; a space they deleted earlier that is still restorable MUST be deleted too. When the partner is still in the space, the space MUST stay with the partner with all its content, and items the person created MUST stay without an author. A person MUST be able to delete only their own account. After deletion the app MUST sign out and show the sign-in screen with a dialog saying the account was deleted, which the person closes with "OK"; the dialog MUST appear only once, right after the deletion.

#### Scenario: Last member deletes the account
- **GIVEN** a signed-in person who is the only member of "Ana & Bia", with moments and photos
- **WHEN** they choose "Delete account" in Settings, type the confirmation word and confirm
- **THEN** their account, profile and profile photo are deleted, "Ana & Bia" with its moments, photos and files is deleted at once, and the app shows the sign-in screen with a dialog saying the account was deleted

#### Scenario: Partner stays with the space
- **GIVEN** Ana and Bia both in "Ana & Bia", where Ana created a moment with photos
- **WHEN** Ana deletes her account
- **THEN** Bia still sees "Ana & Bia" with that moment and its photos, Ana is no longer shown as her partner, and Ana's account and profile photo are gone

#### Scenario: Restorable space is deleted too
- **GIVEN** a person who left their space as last member less than 24 hours ago and has no couple now
- **WHEN** they delete their account
- **THEN** that space and its files are deleted at once and no restore is possible

#### Scenario: Wrong confirmation word
- **GIVEN** the delete-account dialog in pt-BR
- **WHEN** the person types "excluir conta" or leaves the field empty
- **THEN** the delete button stays disabled and nothing is deleted

#### Scenario: Confirmation word with other case
- **GIVEN** the delete-account dialog in en
- **WHEN** the person types " delete "
- **THEN** the delete button is enabled

#### Scenario: Cancel
- **GIVEN** the delete-account dialog
- **WHEN** the person chooses "Cancel"
- **THEN** the dialog closes and the account stays as it was

#### Scenario: Not signed in
- **GIVEN** a request to delete an account without a valid session
- **WHEN** it reaches the server
- **THEN** it is refused and nothing is deleted

#### Scenario: Someone else's account or space
- **GIVEN** Cid, who is not a member of "Ana & Bia"
- **WHEN** Cid deletes his own account
- **THEN** only Cid's account and data are deleted; Ana, Bia and "Ana & Bia" are unchanged, and there is no way for Cid to name another account or space to delete

#### Scenario: Failure keeps the account
- **GIVEN** a deletion where removing the files fails
- **WHEN** the server stops
- **THEN** the account is not deleted, the app says it could not delete the account and to try again, and trying again completes the deletion

#### Scenario: Signing in again later
- **GIVEN** a person whose account was deleted
- **WHEN** they sign in again with the same e-mail or Google account
- **THEN** a new account is created with no couple, profile photo or earlier data, and they see the first-access step

#### Scenario: Closing the deleted-account dialog
- **GIVEN** the sign-in screen showing the dialog that the account was deleted
- **WHEN** the person chooses "OK"
- **THEN** the dialog closes, the sign-in form is ready to use, and reloading the page does not show the dialog again
