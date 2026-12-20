# web-photos Specification

## Purpose

Lets the couple add and delete photos in the web app: on moments and milestones, through
the quick add with suggested moments, and as their own profile photo. It follows the
rules of the app's `moment-photos`, `couple-storage`, `quick-add-photos`,
`suggested-moments`, `photo-gallery` and `user-profile` specs.

## Requirements

### Requirement: Adding photos to an entry

The web app SHALL let a member add photos to a moment on the new moment form and on the
moment screen, and to a milestone on the milestone screen, up to 20 photos at a time. It
SHALL open the device's own file chooser, which offers the gallery, the camera and files.
Each photo SHALL show a preview, its progress while it is sent, and its result. A failed
photo SHALL be retried alone, and SHALL not undo the photos already stored.

#### Scenario: New moment with photos
- **GIVEN** a member filling in a new moment
- **WHEN** they add 3 photos and save
- **THEN** the moment is created, the 3 photos are sent with their progress, and the
  moment screen opens showing them

#### Scenario: Photos added to an existing milestone
- **GIVEN** the screen of the "first trip" milestone with 2 photos
- **WHEN** a member chooses "Add photo" and picks 4 photos
- **THEN** the milestone shows 6 photos, and the Home, the Story and the Gallery show the
  new ones without reloading the page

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

### Requirement: Photos prepared in the browser

The web app SHALL resize each photo in the browser to at most 2048 px on its long side as
JPEG 0.8, upright as it was taken, and SHALL make a thumbnail of at most 400 px as JPEG
0.7. The files sent SHALL carry no EXIF. Of the photo's metadata, the web app SHALL send
only the date it was taken; the location SHALL be read only to group photos in the quick
add, and SHALL NOT be sent or stored.

#### Scenario: Large photo
- **GIVEN** a 4000 × 3000 px photo taken on 2024-06-01 at 18:30
- **WHEN** it is uploaded
- **THEN** the stored photo is 2048 × 1536 px, its thumbnail 400 × 300 px, and its date
  taken is 2024-06-01 18:30 in the member's time zone

#### Scenario: No location leaves the device
- **GIVEN** a photo with a GPS location
- **WHEN** it is uploaded
- **THEN** neither the request nor the stored files contain its location

#### Scenario: Photo without a date
- **GIVEN** a photo whose date was removed
- **WHEN** it is uploaded
- **THEN** it is stored with no date taken

### Requirement: Storage destination and quota

The web app SHALL send each photo where the server decides: to Supabase Storage, or to
the couple's connected Google Drive with only the thumbnail in Supabase Storage. With
Supabase Storage, a set of photos that does not fit in the couple's 50 MB SHALL be refused
before any photo is sent, with the app's "storage full" message.

#### Scenario: Couple with Google Drive
- **GIVEN** a couple whose partner connected Google Drive in the app
- **WHEN** a member adds a photo in the web app
- **THEN** the full photo goes to that Drive, its thumbnail to Supabase Storage, and the
  photo opens in the viewer

#### Scenario: Quota full
- **GIVEN** a couple on Supabase Storage with 49 MB used
- **WHEN** a member sends photos that add up to 3 MB
- **THEN** no photo is sent and the member sees the "storage full" message

### Requirement: Quick add from the Home and the Gallery

The Home and the Gallery SHALL show a "+" that opens the quick add. The quick add SHALL
open the file chooser first, for up to 100 photos, and then ask where they go:
- an entry on the same day as the photos;
- a new moment or milestone, with the date of the earliest photo;
- any other entry, found by name.

Nothing SHALL be stored before a destination is chosen. When the photos are stored, the
quick add SHALL open the entry. Removing every photo, or cancelling the chooser, SHALL
close the quick add.

#### Scenario: Photos from a day with a moment
- **GIVEN** a moment "Beach day" on 2024-01-20
- **WHEN** a member picks 3 photos taken on 2024-01-20 in the quick add
- **THEN** "Beach day" is suggested first, and choosing it adds the photos and opens it

#### Scenario: New moment from the photos
- **GIVEN** a member picks photos taken on 2024-03-02 and 2024-03-03 that form one group
- **WHEN** they choose "New moment" and save it with the title "Weekend"
- **THEN** "Weekend" is created dated 2024-03-02 with the photos, and its screen opens

#### Scenario: Chooser cancelled
- **GIVEN** a member opens the quick add
- **WHEN** they cancel the file chooser
- **THEN** they return to where they were and nothing is stored

#### Scenario: Photos tab without photos
- **GIVEN** a couple with no photos
- **WHEN** a member opens the Photos tab
- **THEN** the screen is titled "Photos", like its tab, and tells them to add the first
  photos with the "+", with no mention of a separate app

### Requirement: Suggested moments in the quick add

When the photos picked in the quick add form more than one group, the quick add SHALL offer
"Split into N moments". It SHALL group the photos as the app does: one group per local
day, split within a day when photos are more than 50 km apart. The member SHALL be able to
review the groups (title, join with the previous group, remove a photo) and save them,
each group creating its moment, or adding to the matching entry, oldest first.

#### Scenario: Two days of photos
- **GIVEN** a member picks 6 photos, 3 taken on 2024-05-10 and 3 on 2024-05-11
- **WHEN** they choose "Split into 2 moments" and save
- **THEN** two moments are created, one on each day, each with its 3 photos

#### Scenario: Join two groups
- **GIVEN** the split step shows 3 groups
- **WHEN** the member joins the second group with the first
- **THEN** 2 groups remain, and the first holds the photos of both

#### Scenario: Too little room
- **GIVEN** a couple on Supabase Storage without room for all the picked photos
- **WHEN** the member saves the split
- **THEN** no moment is created and the member sees the "storage full" message

### Requirement: Deleting a photo

The photo viewer SHALL offer "Delete photo" on photos opened from an entry screen or from
the Gallery. After the member confirms, it SHALL delete the photo's files and its record,
and SHALL show the next photo, or close when none are left. A failure SHALL keep the photo
and show the error.

#### Scenario: Delete from the Gallery
- **GIVEN** a member viewing the third of 5 photos in the Gallery
- **WHEN** they choose "Delete photo" and confirm
- **THEN** the photo is gone from the Gallery, its entry and the Home, and the viewer
  shows the next photo

#### Scenario: Delete cancelled
- **GIVEN** the delete confirmation of a photo
- **WHEN** the member cancels
- **THEN** the photo is kept and the viewer stays on it

#### Scenario: Last photo of an entry
- **GIVEN** a moment with one photo open in the viewer
- **WHEN** a member deletes it
- **THEN** the viewer closes and the moment shows no photos

### Requirement: Profile photo in Settings

The Settings profile section SHALL let a member add, change and remove their own photo.
Before saving, the web app SHALL show a crop step, as the app's system cropper did: a
square frame with a round guide, starting on the centre square, where the member drags
the photo and zooms in (slider, wheel, pinch, or the arrow keys) and then uses or cancels
it. The web app SHALL save the chosen square at 512 × 512 px as JPEG, with no EXIF.
Cancelling SHALL keep the current photo. Removing SHALL ask for confirmation. The new photo SHALL show on the Home at
once, and the partner SHALL see it.

#### Scenario: Add a profile photo
- **GIVEN** a member with no profile photo
- **WHEN** they pick a 3000 × 2000 px photo in Settings and use it without moving it
- **THEN** their photo is the centre square at 512 × 512 px, and the Home shows it
  instead of their initial

#### Scenario: Crop the profile photo
- **GIVEN** the crop step open on a 3000 × 2000 px photo
- **WHEN** the member zooms in, drags the photo to its left edge and uses it
- **THEN** the saved 512 × 512 px photo is the square they framed, and the frame never
  goes past the photo's edges

#### Scenario: Cancel the crop
- **GIVEN** a member with a profile photo and the crop step open on a new one
- **WHEN** they cancel or press Esc
- **THEN** nothing is uploaded and their current photo stays

#### Scenario: Remove the profile photo
- **GIVEN** a member with a profile photo
- **WHEN** they choose "Remove photo" and confirm
- **THEN** the photo is deleted and the Home shows their initial

### Requirement: Only members add or delete photos

Adding and deleting photos, and changing a profile photo, SHALL run under the member's
session through the existing functions and bucket policies. A person who is not a member
of the couple SHALL NOT add a photo to its entries or delete its photos. A member SHALL
change only their own profile photo.

#### Scenario: Former partner
- **GIVEN** a person who left the couple with the moment screen still open
- **WHEN** they try to add or delete a photo
- **THEN** nothing is stored or deleted
- **AND** an upload shows that they are no longer in this space, and a delete shows the generic error

#### Scenario: Another couple's entry
- **GIVEN** a signed-in person from another couple
- **WHEN** they ask the upload function for slots on this couple's moment
- **THEN** the request is refused and no slot is reserved

#### Scenario: Partner's profile photo
- **GIVEN** a member signed in
- **WHEN** they try to write a file in their partner's avatar folder
- **THEN** the storage policy refuses it
