## MODIFIED Requirements

### Requirement: Private photo storage
Photos SHALL be stored privately in the couple's storage: Supabase Storage, or the Google Drive a member connected, where only the full-size photo is kept while its thumbnail stays in Supabase Storage. The bytes MUST go from the device straight to storage through an upload permission created by the server for that couple and file (a signed upload URL for Supabase Storage, a resumable upload session for Google Drive); no Google token MUST reach the device. Before a Drive photo is marked ready, the server MUST check that the file exists in the couple's app folder, has the reserved size and starts as a JPEG. The server MUST record who uploaded each photo. Photos SHALL be shown only through links that expire within an hour, and MUST NOT be reachable by anyone outside the couple.

#### Scenario: Partner sees the photo
- **GIVEN** Ana added a photo to a moment
- **WHEN** Bia opens the moment
- **THEN** she sees the photo, and Ana is recorded as who uploaded it

#### Scenario: Outsider
- **GIVEN** a person from another couple, a former partner or a signed-out caller
- **WHEN** they try to list, download, upload or delete the couple's photos
- **THEN** they are refused

#### Scenario: Photo stored in Drive
- **GIVEN** a couple whose storage is Ana's Google Drive
- **WHEN** Bia adds a photo
- **THEN** its full-size file is in the "You & Me" folder of Ana's Drive, its thumbnail is in Supabase Storage, and Bia's device never received a Google token

#### Scenario: Drive file does not match
- **GIVEN** a Drive upload whose file is missing, has another size or is not a JPEG
- **WHEN** the app asks the server to finish the upload
- **THEN** the photo is not marked ready, its Drive file and thumbnail are removed, and the app says that photo failed

#### Scenario: Expired link to a Drive photo
- **GIVEN** a link to a Drive photo issued more than an hour ago, or altered
- **WHEN** anyone opens it
- **THEN** it is refused

### Requirement: Storage quota
Each couple SHALL have a quota for files kept in Supabase Storage, set by one constant whose current value is 50 MB. The server MUST refuse an upload that would take the couple over the quota, counting photos and thumbnails stored in Supabase Storage and only the thumbnails of photos stored in Google Drive, and the app SHALL say that the space is full in the app language. The moments screen SHALL show the space used and the quota while the couple stores photos in Supabase Storage, and SHALL show that photos are kept in the connected Google Drive otherwise.

#### Scenario: Space shown
- **GIVEN** a couple using 12 MB
- **WHEN** a member opens the moments list
- **THEN** they see that 12 MB of 50 MB are used

#### Scenario: Quota full
- **GIVEN** a couple using 49.8 MB
- **WHEN** a member tries to add a 400 KB photo
- **THEN** the photo is not stored and the app says the space is full

#### Scenario: Drive photos count only their thumbnail
- **GIVEN** a couple storing photos in Ana's Drive and using 12 MB of Supabase Storage
- **WHEN** a member adds a 1.5 MB photo with a 30 KB thumbnail
- **THEN** the couple uses about 12.03 MB of Supabase Storage

#### Scenario: Storage shown in Drive mode
- **GIVEN** a couple whose storage is Ana's Google Drive
- **WHEN** a member opens the moments list
- **THEN** they see that photos are kept in Ana's Google Drive

### Requirement: Viewing and deleting photos
A moment SHALL show its photos as thumbnails, and a member SHALL be able to open a photo full size. A photo kept in a Google Drive that is no longer connected SHALL show its thumbnail and, in place of the full photo, a notice that it is kept in a disconnected Google Drive. Either member SHALL be able to delete a photo after confirming, which frees its space; for a Drive photo the file SHALL be deleted from the Drive when it is connected, and otherwise left in that person's Drive while the photo leaves the app.

#### Scenario: Opening a photo
- **GIVEN** a moment with photos
- **WHEN** a member taps a thumbnail
- **THEN** the photo opens full size

#### Scenario: Deleting a photo
- **GIVEN** a couple using 12 MB with a 500 KB photo
- **WHEN** a member deletes that photo and confirms
- **THEN** it is gone from the moment and the couple uses about 11.5 MB

#### Scenario: Opening a Drive photo
- **GIVEN** a photo kept in Ana's connected Drive
- **WHEN** Bia taps its thumbnail
- **THEN** the photo opens full size

#### Scenario: Photo in a disconnected Drive
- **GIVEN** a photo kept in a Drive that was disconnected
- **WHEN** a member opens it
- **THEN** they see its thumbnail and a notice that it is kept in a disconnected Google Drive, and "Share" is not offered

#### Scenario: Deleting a Drive photo
- **GIVEN** a photo kept in Ana's connected Drive
- **WHEN** Bia deletes it and confirms
- **THEN** it is gone from the moment, from Ana's Drive and its thumbnail from Supabase Storage

#### Scenario: Deleting a photo of a disconnected Drive
- **GIVEN** a photo kept in a disconnected Drive
- **WHEN** a member deletes it and confirms
- **THEN** it is gone from the app and its thumbnail is deleted, and the file stays in that person's Drive
