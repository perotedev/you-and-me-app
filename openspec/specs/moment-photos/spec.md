# moment-photos Specification

## Purpose

Let a couple add the photos of a moment, compressed on the device and kept privately in the
couple's storage within a small quota, and view or remove them.

## Requirements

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

### Requirement: Photo loading placeholders
While a photo is loading, in the moments list, on the moment screen or in the gallery, the app SHALL show a skeleton placeholder with the photo's shape in its place, not a spinner or an empty box, until the image is on screen. The skeleton SHALL pulse gently and SHALL stay still when the device asks for reduced motion. The placeholder SHALL be clearly visible against the screen behind it at every point of its pulse, with the same neutral color on every palette, and on the gallery's dark backdrop. In the gallery, a photo's thumbnail SHALL be shown, once loaded, while the full-size photo loads. When a photo cannot be loaded, its placeholder SHALL stop pulsing.

#### Scenario: Slow connection
- **GIVEN** a moment with three photos and a slow connection
- **WHEN** a member opens the moment
- **THEN** three pulsing placeholders are shown where the thumbnails go, each replaced by its photo when it arrives

#### Scenario: Reduced motion
- **GIVEN** a device set to reduce motion
- **WHEN** photos are loading
- **THEN** the placeholders are shown without pulsing

#### Scenario: Photo that cannot load
- **GIVEN** a photo whose link fails to load
- **WHEN** the moment is shown
- **THEN** its placeholder stays in place, no longer pulsing, and still plainly visible

#### Scenario: Visible on every palette
- **GIVEN** a member using the blue, pink or neutral palette on a slow connection
- **WHEN** photos are loading on the moment screen
- **THEN** the placeholders are plainly visible grey shapes, the same grey on every palette, never fading into the background during the pulse

#### Scenario: Visible in the gallery
- **GIVEN** a member opening a photo in the gallery on a slow connection
- **WHEN** the photo is loading over the dark backdrop
- **THEN** a plainly visible light placeholder is shown in its place

#### Scenario: Outsider
- **GIVEN** someone who is not a member of the couple
- **WHEN** they try to open one of the couple's moments
- **THEN** they see no placeholders and no photos of that moment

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
