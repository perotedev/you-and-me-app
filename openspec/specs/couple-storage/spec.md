# couple-storage Specification

## Purpose

Where a couple's photos are kept: the app's own storage by default, or the Google Drive
of one partner, who can connect and disconnect it from Settings.

## Requirements

### Requirement: Couple storage destination
A couple SHALL have one storage destination for new photos: Supabase Storage by default, or the Google Drive one member connected. Both members SHALL upload to and view from that destination with their own accounts. Settings and the moments screen SHALL show the current destination, naming who connected the Drive. Each photo SHALL keep the destination it was stored in; changing the destination MUST NOT move existing photos.

#### Scenario: Default storage
- **GIVEN** a couple that never connected a Drive
- **WHEN** a member opens Settings
- **THEN** the storage section says photos are kept in the app's storage and offers "Connect Google Drive"

#### Scenario: Partner uploads to the connected Drive
- **GIVEN** Ana connected her Google Drive and Bia signs in with e-mail only
- **WHEN** Bia adds a photo to a moment
- **THEN** the full-size photo is stored in the "You & Me" folder of Ana's Drive and Bia is recorded as who uploaded it

#### Scenario: Older photos stay
- **GIVEN** a couple with 10 photos in Supabase Storage
- **WHEN** a member connects a Drive
- **THEN** those 10 photos stay in Supabase Storage and still open, and only new photos go to the Drive

### Requirement: Connecting a Google Drive
A member of a couple with no connected Drive SHALL be able to connect their own Google Drive from Settings. Before opening Google, the app SHALL say that photos will be kept in that person's Drive, which they can see and manage outside the app. The app MUST ask Google only for access to files it creates (`drive.file`) and MUST NOT change the scopes used for sign-in. On success the app SHALL create a "You & Me" folder in that Drive. The Google tokens MUST be kept only on the server, encrypted, and MUST NOT reach any device or be readable by members. A member MUST NOT connect a Drive while another one is connected for the couple.

#### Scenario: Connecting
- **GIVEN** Ana, a member whose couple stores photos in Supabase Storage
- **WHEN** she chooses "Connect Google Drive", reads the notice and allows access in Google
- **THEN** a "You & Me" folder exists in her Drive and both Ana and Bia see "Google Drive of Ana" as the storage

#### Scenario: Google access refused
- **GIVEN** a member on Google's consent page
- **WHEN** they cancel or deny access
- **THEN** nothing changes and Settings still offers "Connect Google Drive"

#### Scenario: Already connected
- **GIVEN** a couple whose Drive Ana connected
- **WHEN** Bia opens Settings
- **THEN** she sees the storage is "Google Drive of Ana" and no option to connect another Drive

#### Scenario: Not a member
- **GIVEN** Cid, who is not a member of the couple, or a signed-out caller
- **WHEN** they try to start or complete a Drive connection for that couple
- **THEN** they are refused and the couple's storage is unchanged

#### Scenario: Forged or expired return from Google
- **GIVEN** a return from Google whose state was not issued by the app for that member, or is older than 15 minutes
- **WHEN** it reaches the server
- **THEN** it is refused and no token is stored

### Requirement: Disconnecting the Drive
The member who connected the Drive SHALL be able to disconnect it from Settings after confirming; the other member MUST NOT. The connection SHALL also end when the person revokes the app's access in their Google account or deletes their app account. When it ends, the server MUST delete its Google tokens and revoke them when possible, new photos SHALL go to Supabase Storage again, and photos kept in that Drive SHALL show their thumbnail but, in place of the full photo, a notice that the photo is kept in a disconnected Google Drive. Their files MUST stay in that person's Drive. Reconnecting the same Google account SHALL make those photos available again.

#### Scenario: Disconnecting
- **GIVEN** Ana connected her Drive and the couple has 20 photos there
- **WHEN** Ana disconnects it and confirms
- **THEN** new photos go to Supabase Storage, the 20 photos show their thumbnails, and opening one says it is kept in a disconnected Google Drive

#### Scenario: Partner cannot disconnect
- **GIVEN** a Drive connected by Ana
- **WHEN** Bia opens the storage section
- **THEN** she sees no option to disconnect it, and a direct request from her is refused

#### Scenario: Access revoked in Google
- **GIVEN** Ana removed the app's access in her Google account
- **WHEN** a member next uploads or opens a full photo
- **THEN** the connection is marked disconnected, the upload goes to Supabase Storage and the photo shows the disconnected notice

#### Scenario: Reconnecting the same account
- **GIVEN** a disconnected Drive that Ana had connected, with 20 photos in it
- **WHEN** Ana connects the same Google account again
- **THEN** the 20 photos open full size again and new photos go to that Drive

#### Scenario: Connecting a different Drive later
- **GIVEN** a disconnected Drive with photos, and Bia connects her own Drive
- **WHEN** a member opens one of the older photos
- **THEN** it still shows the disconnected notice, and new photos go to Bia's Drive

#### Scenario: The connected person deletes their account
- **GIVEN** Ana connected the Drive and Bia stays in the couple
- **WHEN** Ana deletes her account
- **THEN** the Drive is disconnected, its files stay in Ana's Drive, and Bia sees the disconnected notice on those photos and uploads to Supabase Storage

### Requirement: Reading the Drive's space

A member SHALL be able to ask the server for the space of their couple's connected Drive:
the Google account's storage limit (absent when unlimited) and usage, in bytes. The server
SHALL read it from Google with the connection's stored access and the existing
`drive.file` scope, and SHALL return only these two numbers. It MUST NOT return tokens,
file names or any other account data. A request with no connected Drive SHALL answer that
none is connected. A revoked access SHALL end the connection, as for uploads.

#### Scenario: Space read
- **GIVEN** Ana connected her Drive, which uses 3.2 GB of 15 GB
- **WHEN** Bia asks for the Drive's space
- **THEN** she receives the limit and the usage in bytes and nothing else

#### Scenario: No Drive connected
- **GIVEN** a couple with no connected Drive
- **WHEN** a member asks for the Drive's space
- **THEN** the server answers that no Drive is connected and calls no Google API

#### Scenario: Not signed in or not a member
- **GIVEN** a signed-out caller, or a signed-in person who is in no couple
- **WHEN** they ask for a Drive's space
- **THEN** the request is refused
