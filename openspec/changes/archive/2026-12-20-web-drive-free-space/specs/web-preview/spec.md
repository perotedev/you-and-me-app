## ADDED Requirements

### Requirement: Drive space in Settings

When the couple has a Google Drive connected, the Settings storage section SHALL show that
Drive's space as a second sentence and bar: the used space against the Google account's
limit, or only the used space when the account has no limit. It SHALL name whose Drive it
is ("your Google Drive" for the member who connected it, the partner's name otherwise) and
SHALL say that the space is shared by the whole Google account. Both members SHALL see it.
While it loads the section SHALL show a placeholder; when it cannot be read, the Drive bar
SHALL NOT be shown and the rest of the section SHALL stay as it is. The space SHALL be read
through the server with the connection's existing access; no token SHALL reach the device
and no other Google scope SHALL be asked for.

#### Scenario: Drive with a limit
- **GIVEN** a couple whose Drive Ana connected, with 3.2 GB used of 15 GB
- **WHEN** Ana opens Settings
- **THEN** the storage section shows "Your Google Drive: 3.2 GB of 15 GB used" with a
  matching bar, says the space is shared by the whole Google account, and still shows the
  app's storage bar

#### Scenario: Partner sees it
- **GIVEN** the same couple
- **WHEN** Bia opens Settings
- **THEN** she sees "Google Drive of Ana: 3.2 GB of 15 GB used" with the bar

#### Scenario: No limit
- **GIVEN** a connected Google account whose storage has no limit
- **WHEN** a member opens Settings
- **THEN** the section shows the used space without a bar

#### Scenario: No Drive
- **GIVEN** a couple with no Drive connected
- **WHEN** a member opens Settings
- **THEN** no Drive space is shown and nothing is asked of Google

#### Scenario: Access revoked
- **GIVEN** Ana removed the app's access in her Google account
- **WHEN** a member opens Settings
- **THEN** no Drive bar is shown, the connection is marked disconnected, and the section
  says photos are kept in the app's storage after it reads the status again

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks the server for a Drive's space
- **THEN** he gets only his own couple's Drive space, never Ana and Bia's
