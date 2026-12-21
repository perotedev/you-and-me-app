## MODIFIED Requirements

### Requirement: Photo metadata
Each photo SHALL be prepared on the device before it is sent: resized to at most 2048 px on its long side as JPEG 0.8, upright as it was taken, with a thumbnail of at most 400 px as JPEG 0.7. The date a photo was taken SHALL be read from its EXIF when available and stored with the photo. GPS location and all other EXIF data MUST NOT be sent or stored, and the stored images MUST NOT contain them.

#### Scenario: Photo with EXIF
- **GIVEN** a photo taken on 2024-06-12 with GPS location in its EXIF
- **WHEN** a member adds it to a moment
- **THEN** the photo keeps 2024-06-12 as the date it was taken, and neither the request,
  the app nor the stored files have its location

#### Scenario: Large photo
- **GIVEN** a 4000 × 3000 px photo taken on 2024-06-01 at 18:30
- **WHEN** it is uploaded
- **THEN** the stored photo is 2048 × 1536 px, its thumbnail 400 × 300 px, and its date
  taken is 2024-06-01 18:30 in the member's time zone

#### Scenario: Photo without a date
- **GIVEN** a photo whose date was removed
- **WHEN** it is uploaded
- **THEN** it is stored with no date taken

### Requirement: Storage quota
Each couple SHALL have a quota for files kept in Supabase Storage, set by one constant whose current value is 50 MB. The server MUST refuse an upload that would take the couple over the quota, counting photos and thumbnails stored in Supabase Storage and only the thumbnails of photos stored in Google Drive. A set of photos that does not fit SHALL be refused before any photo is sent, and the app SHALL say that the space is full in the app language. Settings SHALL show the space used and the quota, and where new photos go (see `couple-storage`).

#### Scenario: Space shown
- **GIVEN** a couple using 12 MB
- **WHEN** a member opens Settings
- **THEN** they see that 12 MB of 50 MB are used

#### Scenario: Quota full
- **GIVEN** a couple using 49 MB
- **WHEN** a member sends photos that add up to 3 MB
- **THEN** no photo is sent and the app says the space is full

#### Scenario: Drive photos count only their thumbnail
- **GIVEN** a couple storing photos in Ana's Drive and using 12 MB of Supabase Storage
- **WHEN** a member adds a 1.5 MB photo with a 30 KB thumbnail
- **THEN** the couple uses about 12.03 MB of Supabase Storage

#### Scenario: Storage shown in Drive mode
- **GIVEN** a couple whose storage is Ana's Google Drive
- **WHEN** a member opens Settings
- **THEN** they see that photos are kept in Ana's Google Drive

#### Scenario: Another couple's usage
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens Settings
- **THEN** he sees only his own couple's space used, never Ana's couple's

## ADDED Requirements

### Requirement: Adding photos to an entry

A member SHALL be able to add photos to a moment on the new moment form and on the moment
screen, and to a milestone on the milestone screen, up to 20 photos at a time, through the
device's own file chooser, which offers the gallery, the camera and files. Each photo SHALL
show a preview, its progress while it is sent, and its result. A failed photo SHALL be
retried alone without undoing the photos already stored. A photo SHALL be kept only if its
stored files have the declared sizes and are JPEG images.

#### Scenario: New moment with photos
- **GIVEN** a member filling in a new moment
- **WHEN** they add 3 photos and save
- **THEN** the moment is created, the 3 photos are sent with their progress, and the
  moment screen opens showing them

#### Scenario: Photos added to an existing milestone
- **GIVEN** the screen of the "first trip" milestone with 2 photos
- **WHEN** a member chooses "Add photo" and picks 4 photos
- **THEN** the milestone shows 6 photos, and the Story and the gallery show the new ones
  without reloading the page

#### Scenario: One photo fails
- **GIVEN** a member sending 5 photos to a moment
- **WHEN** the connection drops during the third photo
- **THEN** the other photos are stored, the third shows an error, and "Try again" sends
  only that photo

#### Scenario: More than 20 photos
- **GIVEN** a member adding photos to a moment
- **WHEN** they pick 25 photos
- **THEN** only the first 20 are kept

#### Scenario: Photo the browser cannot read
- **GIVEN** a member picks a file the browser cannot decode
- **WHEN** it is prepared
- **THEN** that photo shows an error in the member's language and the others go on

#### Scenario: Taking a photo on a phone
- **GIVEN** a member adding photos to a moment on a phone
- **WHEN** they choose the camera in the file chooser and take a picture
- **THEN** the photo is added like one from the gallery, with the date it was taken and
  without its location

#### Scenario: Stored file is not a photo
- **GIVEN** an upload whose stored file has the declared size but is not a JPEG image
- **WHEN** the upload is completed
- **THEN** the photo is reported as failed, its files are removed and it is not added to the moment

#### Scenario: Another couple's entry
- **GIVEN** a signed-in person from another couple, or a former partner
- **WHEN** they ask the server for upload slots on this couple's moment
- **THEN** the request is refused and no slot is reserved

## REMOVED Requirements

### Requirement: Adding photos
**Reason**: It described the Expo app's photo source sheet and its camera permission prompt. In the web app the device's file chooser offers the gallery, the camera and files.
**Migration**: See "Adding photos to an entry" in this capability.
