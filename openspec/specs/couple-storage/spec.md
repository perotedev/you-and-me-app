# couple-storage Specification

## Purpose

Where a couple's photos are kept: the app's own storage by default, or the Google Drive
of one partner, who can connect and disconnect it from Settings.

## Requirements

### Requirement: Couple storage destination
Each new photo SHALL go to one destination, chosen for the member who sends it: their own connected Google Drive; else the partner's connected Google Drive; else Supabase Storage. Both members SHALL view every photo with their own accounts, whatever its destination, and a moment or milestone MAY hold photos from different destinations. Settings SHALL show where each member's new photos go, naming whose Drive it is. Each photo SHALL keep the destination it was stored in; connecting or disconnecting a Drive MUST NOT move existing photos.

#### Scenario: Default storage
- **GIVEN** a couple that never connected a Drive
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage and offers "Connect Google Drive"

#### Scenario: Partner uploads to the connected Drive
- **GIVEN** Ana connected her Google Drive, Bia has none and signs in with e-mail only
- **WHEN** Bia adds a photo to a moment
- **THEN** the full-size photo is stored in the "You & Me" folder of Ana's Drive and Bia is recorded as who uploaded it

#### Scenario: Each partner's own Drive
- **GIVEN** Ana and Bia both connected their own Google Drive
- **WHEN** Ana adds two photos and Bia adds one photo to the same moment
- **THEN** Ana's two photos are stored in Ana's Drive, Bia's photo in Bia's Drive, and both members see the three photos together in the moment

#### Scenario: Older photos stay
- **GIVEN** a couple with 10 photos in Supabase Storage and 5 photos Bia sent to Ana's Drive
- **WHEN** Bia connects her own Drive
- **THEN** the 10 photos stay in Supabase Storage, the 5 photos stay in Ana's Drive, all still open, and only Bia's new photos go to Bia's Drive

#### Scenario: Not a member
- **GIVEN** Cid, signed in and not a member of the couple
- **WHEN** he tries to add a photo to the couple's moment
- **THEN** the request is refused and no destination is reserved

### Requirement: Connecting a Google Drive
A member with no connected Drive of their own SHALL be able to connect their own Google Drive from Settings, whether or not the partner has one. Before opening Google, the app SHALL say that the member's new photos will be kept in their Drive, which they can see and manage outside the app. The app MUST ask Google only for access to files it creates (`drive.file`) and MUST NOT change the scopes used for sign-in. On success the app SHALL create a "You & Me" folder in that Drive. The Google tokens MUST be kept only on the server, encrypted, and MUST NOT reach any device or be readable by members. A member MUST NOT have two connected Drives at once, and a Google account already connected by the partner MUST NOT be connected again by the member.

#### Scenario: Connecting
- **GIVEN** Ana, a member whose couple stores photos in Supabase Storage
- **WHEN** she chooses "Connect Google Drive", reads the notice and allows access in Google
- **THEN** a "You & Me" folder exists in her Drive and both Ana and Bia see that photos go to Ana's Google Drive

#### Scenario: Second partner connects
- **GIVEN** a couple whose Drive Ana connected
- **WHEN** Bia chooses "Connect Google Drive" and allows access with her own Google account
- **THEN** both Drives are connected, Bia's new photos go to Bia's Drive and Ana's to Ana's

#### Scenario: Google access refused
- **GIVEN** a member on Google's consent page
- **WHEN** they cancel or deny access
- **THEN** nothing changes and Settings still offers them "Connect Google Drive"

#### Scenario: Already connected
- **GIVEN** a member whose own Drive is connected
- **WHEN** they open Settings or ask the server to start another connection
- **THEN** they see no option to connect another Drive, and the request is refused

#### Scenario: Partner's Google account
- **GIVEN** Ana connected her Google account
- **WHEN** Bia allows access in Google with that same Google account
- **THEN** nothing is connected for Bia, Ana's connection stays, and Bia is told that this Google account is already connected by Ana

#### Scenario: Not a member
- **GIVEN** Cid, who is not a member of the couple, or a signed-out caller
- **WHEN** they try to start or complete a Drive connection for that couple
- **THEN** they are refused and the couple's storage is unchanged

#### Scenario: Forged or expired return from Google
- **GIVEN** a return from Google whose state was not issued by the app for that member, or is older than 15 minutes
- **WHEN** it reaches the server
- **THEN** it is refused and no token is stored

### Requirement: Disconnecting the Drive
Each member SHALL be able to disconnect their own Drive from Settings after confirming; a member MUST NOT disconnect the partner's. The connection SHALL also end when the person revokes the app's access in their Google account, leaves the couple, or deletes their app account. When it ends, the server MUST delete its Google tokens and revoke them when possible, that member's new photos SHALL go to the next destination (the partner's Drive, else Supabase Storage), and photos kept in that Drive SHALL show their thumbnail but, in place of the full photo, a notice that the photo is kept in a disconnected Google Drive. Their files MUST stay in that person's Drive. The other member's Drive, if any, SHALL stay connected. Reconnecting the same Google account SHALL make those photos available again.

#### Scenario: Disconnecting
- **GIVEN** Ana connected her Drive, Bia has none, and the couple has 20 photos in Ana's Drive
- **WHEN** Ana disconnects it and confirms
- **THEN** new photos of both go to Supabase Storage, the 20 photos show their thumbnails, and opening one says it is kept in a disconnected Google Drive

#### Scenario: Disconnecting with two Drives
- **GIVEN** Ana and Bia both connected their own Drive
- **WHEN** Ana disconnects hers and confirms
- **THEN** Bia's Drive stays connected, and the new photos of both go to Bia's Drive

#### Scenario: Partner cannot disconnect
- **GIVEN** a Drive connected by Ana
- **WHEN** Bia opens the storage section
- **THEN** she sees no option to disconnect Ana's Drive, and a direct request from her disconnects only her own Drive, if any

#### Scenario: Access revoked in Google
- **GIVEN** Ana removed the app's access in her Google account, and Bia has no Drive
- **WHEN** a member next uploads or opens a full photo
- **THEN** the connection is marked disconnected, the upload goes to Supabase Storage and the photo shows the disconnected notice

#### Scenario: Access revoked with the partner's Drive connected
- **GIVEN** Ana and Bia both connected a Drive, and Ana removed the app's access in Google
- **WHEN** Ana next uploads a photo
- **THEN** Ana's connection is marked disconnected and the photo goes to Bia's Drive

#### Scenario: Reconnecting the same account
- **GIVEN** a disconnected Drive that Ana had connected, with 20 photos in it
- **WHEN** Ana connects the same Google account again
- **THEN** the 20 photos open full size again and Ana's new photos go to that Drive

#### Scenario: Connecting a different Drive later
- **GIVEN** a disconnected Drive with photos, and Bia connects her own Drive
- **WHEN** a member opens one of the older photos
- **THEN** it still shows the disconnected notice, and new photos go to Bia's Drive

#### Scenario: The connected person deletes their account
- **GIVEN** Ana connected the Drive and Bia stays in the couple
- **WHEN** Ana deletes her account
- **THEN** Ana's Drive is disconnected, its files stay in Ana's Drive, Bia sees the disconnected notice on those photos, and Bia uploads to her own Drive if connected, else Supabase Storage

#### Scenario: The connected person leaves the couple
- **GIVEN** Ana and Bia each connected their own Drive, and the couple has 10 photos in Bia's Drive
- **WHEN** Bia leaves the couple
- **THEN** Bia's connection is disconnected and its tokens are deleted, Ana's new photos go to Ana's Drive and never to Bia's, the 10 photos show their thumbnails with the disconnected notice, and their files stay in Bia's Drive

#### Scenario: Leaving without a Drive
- **GIVEN** Ana connected her Drive and Bia has none
- **WHEN** Bia leaves the couple
- **THEN** Ana's Drive stays connected and keeps receiving Ana's new photos

### Requirement: Reading the Drive's space

A member SHALL be able to ask the server for the space of each of their couple's connected Drives: whose Drive it is, the Google account's storage limit (absent when unlimited) and usage, in bytes. The server SHALL read it from Google with each connection's stored access and the existing `drive.file` scope, and SHALL return only these values. It MUST NOT return tokens, file names or any other account data. With no connected Drive it SHALL return an empty list. A revoked access SHALL end that connection and leave it out of the answer.

#### Scenario: Space read
- **GIVEN** Ana and Bia both connected their Drive
- **WHEN** Bia asks for the Drives' space
- **THEN** she receives, for Ana's Drive and for her own, who connected it, the limit and the usage in bytes, and nothing else

#### Scenario: No Drive connected
- **GIVEN** a couple with no connected Drive
- **WHEN** a member asks for the Drives' space
- **THEN** the server answers an empty list and calls no Google API

#### Scenario: Not signed in or not a member
- **GIVEN** a signed-out caller, or a signed-in person who is in no couple
- **WHEN** they ask for a Drive's space
- **THEN** the request is refused

### Requirement: Storage section in Settings

The Settings storage section, after "Our space", SHALL say where each member's new photos
go and SHALL show the space the couple's photos use in the app's storage against its quota,
as text and a bar, with or without Drives connected. It SHALL list the member's own Google
Drive and the partner's, each as connected or not. The partner's Drive SHALL be shown
without actions. While loading it SHALL show placeholders, not a wrong value, and failures
SHALL show the app's error texts and change nothing.

#### Scenario: App storage
- **GIVEN** a couple with no Drive connected that uses 12 MB of the app's storage
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage, shows
  "12 MB of 50 MB used with photos" with a matching bar, and offers "Connect Google Drive"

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

#### Scenario: Not a member
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he asks for Ana and Bia's usage or Drive status
- **THEN** he gets neither

### Requirement: Connecting in a new tab

To connect their own Drive, the app SHALL show the notice first, then open Google's
consent page in a new tab and say to finish there and come back. It SHALL read the status
again when the app's tab comes back to the front. Disconnecting SHALL ask for confirmation,
which Esc or Cancel closes without changing anything.

#### Scenario: Connect from the web
- **GIVEN** Ana in Settings with no Drive of her own
- **WHEN** she chooses "Connect Google Drive", reads the notice and continues
- **THEN** Google's consent page opens in a new tab and the section says to finish there
  and come back
- **AND** after she allows access and returns to the tab, the section says her photos go
  to her Google Drive and offers "Disconnect Google Drive"

#### Scenario: Consent cancelled
- **GIVEN** Ana sent to Google's consent page
- **WHEN** she cancels there and returns to the tab
- **THEN** the section is unchanged and still offers her "Connect Google Drive"

#### Scenario: Disconnect from the web
- **GIVEN** Ana, who connected her own Drive, and Bia with none
- **WHEN** she chooses "Disconnect Google Drive" and confirms
- **THEN** the section says the app's storage again and new photos go there
- **AND** Esc or Cancel in the confirmation changes nothing

#### Scenario: A Drive connected meanwhile
- **GIVEN** Ana and Bia both in Settings with no Drive connected
- **WHEN** Ana connects her Drive and Bia then connects hers
- **THEN** both Drives stay connected, and each member's new photos go to their own Drive

#### Scenario: Not a member connects
- **GIVEN** Cid, signed in and a member of another couple
- **WHEN** he connects or disconnects a Drive
- **THEN** it acts only on his own Drive in his own couple, and Ana and Bia's storage is
  unchanged

### Requirement: Drive space in Settings

For each connected Google Drive of the couple, the storage section SHALL show that Drive's
space as a sentence and a bar: the used space against the Google account's limit, or only
the used space when the account has no limit. It SHALL name whose Drive it is ("your Google
Drive" or the partner's name) and SHALL say that the space is shared by the whole Google
account. Both members SHALL see every connected Drive's space. When a Drive's space cannot
be read, only that Drive's bar SHALL be left out.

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
