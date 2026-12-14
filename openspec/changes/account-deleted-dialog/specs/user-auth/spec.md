## MODIFIED Requirements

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
