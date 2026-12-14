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
Photos SHALL be stored privately in the couple's storage, which for this change is Supabase Storage. The bytes MUST go from the device straight to storage through an upload permission created by the server for that couple and file; the server MUST record who uploaded each photo. Photos SHALL be shown only through links that expire within an hour, and MUST NOT be reachable by anyone outside the couple.

#### Scenario: Partner sees the photo
- **GIVEN** Ana added a photo to a moment
- **WHEN** Bia opens the moment
- **THEN** she sees the photo, and Ana is recorded as who uploaded it

#### Scenario: Outsider
- **GIVEN** a person from another couple, a former partner or a signed-out caller
- **WHEN** they try to list, download, upload or delete the couple's photos
- **THEN** they are refused

### Requirement: Storage quota
Each couple SHALL have a quota for photos kept in Supabase Storage, set by one constant whose current value is 50 MB. The server MUST refuse an upload that would take the couple over the quota, counting photos and thumbnails, and the app SHALL say that the space is full in the app language. The moments screen SHALL show the space used and the quota.

#### Scenario: Space shown
- **GIVEN** a couple using 12 MB
- **WHEN** a member opens the moments list
- **THEN** they see that 12 MB of 50 MB are used

#### Scenario: Quota full
- **GIVEN** a couple using 49.8 MB
- **WHEN** a member tries to add a 400 KB photo
- **THEN** the photo is not stored and the app says the space is full

### Requirement: Viewing and deleting photos
A moment SHALL show its photos as thumbnails, and a member SHALL be able to open a photo full size. Either member SHALL be able to delete a photo after confirming, which frees its space.

#### Scenario: Opening a photo
- **GIVEN** a moment with photos
- **WHEN** a member taps a thumbnail
- **THEN** the photo opens full size

#### Scenario: Deleting a photo
- **GIVEN** a couple using 12 MB with a 500 KB photo
- **WHEN** a member deletes that photo and confirms
- **THEN** it is gone from the moment and the couple uses about 11.5 MB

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
