# moment-photos Specification

## Purpose

Let a couple add the photos of a moment, compressed on the device and kept privately in the
couple's storage within a small quota, and view or remove them.

## Requirements

### Requirement: Adding photos
A member SHALL be able to add one or more photos to a moment while creating it or later, from the device's gallery or the computer, or take one with the phone's camera. Each photo SHALL be compressed on the device to at most 2048 pixels on its long side as JPEG, with a thumbnail made on the device. The upload SHALL show progress per photo and let a failed photo be retried without re-sending the others. A photo SHALL be kept only if its stored files have the declared sizes and are JPEG images.

#### Scenario: Several photos
- **GIVEN** a member creating a moment
- **WHEN** they pick three photos and save
- **THEN** the moment has three photos, each shown with its thumbnail

#### Scenario: Failed photo
- **GIVEN** three photos uploading and the connection drops during the third
- **WHEN** the connection returns and the member retries
- **THEN** only the third photo is sent again and the moment ends with three photos

#### Scenario: Stored file is not a photo
- **GIVEN** an upload whose stored file has the declared size but is not a JPEG image
- **WHEN** the upload is completed
- **THEN** the photo is reported as failed, its files are removed and it is not added to the moment

#### Scenario: Taking a photo
- **GIVEN** a member adding photos to a moment on a phone
- **WHEN** they choose "Take photo", allow the camera and take a picture
- **THEN** the photo is added to the moment like one from the gallery, with the date it was taken and without its location

#### Scenario: Camera not allowed
- **GIVEN** a member who has not allowed the app to use the camera
- **WHEN** they choose "Take photo" and refuse
- **THEN** no photo is added and the app says how to allow the camera in the phone's settings

### Requirement: Photo metadata
The date a photo was taken SHALL be read from its EXIF when available and stored with the photo. GPS location and all other EXIF data MUST NOT be stored, and the stored image MUST NOT contain them.

#### Scenario: Photo with EXIF
- **GIVEN** a photo taken on 2024-06-12 with GPS location in its EXIF
- **WHEN** a member adds it to a moment
- **THEN** the photo keeps 2024-06-12 as the date it was taken, and neither the app nor the stored file has its location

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
Each couple SHALL have a quota for files kept in Supabase Storage, set by one constant whose current value is 50 MB. The server MUST refuse an upload that would take the couple over the quota, counting photos and thumbnails stored in Supabase Storage and only the thumbnails of photos stored in Google Drive, and the app SHALL say that the space is full in the app language. The Gallery tab SHALL show the space used and the quota while the couple stores photos in Supabase Storage, and SHALL show that photos are kept in the connected Google Drive otherwise.

#### Scenario: Space shown
- **GIVEN** a couple using 12 MB
- **WHEN** a member opens the Gallery tab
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
- **WHEN** a member opens the Gallery tab
- **THEN** they see that photos are kept in Ana's Google Drive

#### Scenario: Another couple's usage
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Gallery tab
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
