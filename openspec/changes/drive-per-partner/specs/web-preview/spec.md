## MODIFIED Requirements

### Requirement: Storage in Settings

The Settings tab SHALL have a "Storage" section after "Our space". It SHALL say where each
member's new photos go, following the destination rule of `couple-storage`, and SHALL show
the space the couple's photos use in the app's storage against its quota, as text and a
bar, with or without Drives connected. It SHALL list the member's own Google Drive and the
partner's, each as connected or not. While the status or the usage is loading, the section
SHALL show placeholders, not a wrong value. A member with no Drive of their own SHALL be
able to connect it, even when the partner has one: the web app SHALL show the app's notice
first, then open Google's consent page in a new tab, say to finish there and come back,
and read the status again when the tab comes back to the front. A member SHALL see
"Disconnect Google Drive" only for their own Drive, which SHALL ask for confirmation. The
partner's Drive SHALL be shown without actions. The web SHALL NOT ask Google for any other
scope. Failures SHALL show the app's error texts and change nothing.

#### Scenario: App storage
- **GIVEN** a couple with no Drive connected that uses 12 MB of the app's storage
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage, shows
  "12 MB of 50 MB used with photos" with a matching bar, and offers "Connect Google Drive"

#### Scenario: Connect from the web
- **GIVEN** Ana in Settings with no Drive of her own
- **WHEN** she chooses "Connect Google Drive", reads the notice and continues
- **THEN** Google's consent page opens in a new tab and the section says to finish there
  and come back
- **AND** after she allows access and returns to the tab, the section says her photos go
  to her Google Drive and offers "Disconnect Google Drive"

#### Scenario: Consent cancelled
- **GIVEN** Ana sent to Google's consent page from the web
- **WHEN** she cancels there and returns to the tab
- **THEN** the section is unchanged and still offers her "Connect Google Drive"

#### Scenario: Partner's Drive
- **GIVEN** a couple whose Drive Ana connected, and Bia has none
- **WHEN** Bia opens Settings
- **THEN** the section says both members' photos go to Ana's Google Drive, shows Ana's
  Drive without actions, and offers Bia "Connect Google Drive" for her own

#### Scenario: Both Drives
- **GIVEN** Ana and Bia both connected their own Drive
- **WHEN** Ana opens Settings
- **THEN** the section says her photos go to her Google Drive and Bia's to Bia's, offers
  "Disconnect Google Drive" for Ana's Drive only, and shows Bia's Drive without actions

#### Scenario: Disconnect from the web
- **GIVEN** Ana, who connected her own Drive, and Bia with none
- **WHEN** she chooses "Disconnect Google Drive" and confirms
- **THEN** the section says the app's storage again and new photos go there
- **AND** Esc or Cancel in the confirmation changes nothing

#### Scenario: A Drive connected meanwhile
- **GIVEN** Ana and Bia both in Settings with no Drive connected
- **WHEN** Ana connects her Drive and Bia then connects hers
- **THEN** both Drives stay connected, and each member's new photos go to their own Drive

#### Scenario: Partner's Google account
- **GIVEN** Ana connected her Google account
- **WHEN** Bia connects from the web and allows access with that same Google account
- **THEN** Bia's section shows no Drive of her own and Ana's stays connected

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks for Ana and Bia's usage or Drive status
- **THEN** he gets neither, and connecting or disconnecting a Drive acts only on his own
  Drive in his own couple, so Ana and Bia's storage is unchanged

### Requirement: Drive space in Settings

For each connected Google Drive of the couple, the Settings storage section SHALL show that
Drive's space as a sentence and a bar: the used space against the Google account's limit,
or only the used space when the account has no limit. It SHALL name whose Drive it is
("your Google Drive" or the partner's name) and SHALL say that the space is shared by the
whole Google account. Both members SHALL see every connected Drive's space. While it loads
the section SHALL show a placeholder; when a Drive's space cannot be read, that Drive's bar
SHALL NOT be shown and the rest of the section SHALL stay as it is. The space SHALL be read
through the server with each connection's existing access; no token SHALL reach the device
and no other Google scope SHALL be asked for.

#### Scenario: Drive with a limit
- **GIVEN** only Ana's Drive is connected, with 3.2 GB used of 15 GB
- **WHEN** Ana opens Settings
- **THEN** the storage section shows "Your Google Drive: 3.2 GB of 15 GB used" with a
  matching bar, says the space is shared by the whole Google account, and still shows the
  app's storage bar

#### Scenario: Two Drives
- **GIVEN** Ana's Drive uses 3.2 GB of 15 GB and Bia's uses 40 GB of 100 GB
- **WHEN** Ana opens Settings
- **THEN** she sees "Your Google Drive: 3.2 GB of 15 GB used" and "Google Drive of Bia:
  40 GB of 100 GB used", each with a matching bar

#### Scenario: Partner sees it
- **GIVEN** only Ana's Drive is connected, with 3.2 GB used of 15 GB
- **WHEN** Bia opens Settings
- **THEN** she sees "Google Drive of Ana: 3.2 GB of 15 GB used" with the bar

#### Scenario: No limit
- **GIVEN** a connected Google account whose storage has no limit
- **WHEN** a member opens Settings
- **THEN** that Drive's used space is shown without a bar

#### Scenario: No Drive
- **GIVEN** a couple with no Drive connected
- **WHEN** a member opens Settings
- **THEN** no Drive space is shown and nothing is asked of Google

#### Scenario: Access revoked
- **GIVEN** Ana removed the app's access in her Google account
- **WHEN** a member opens Settings
- **THEN** no bar is shown for Ana's Drive, her connection is marked disconnected, and
  the section reflects the new destinations after it reads the status again

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks the server for Drive space
- **THEN** he gets only his own couple's Drives, never Ana and Bia's
