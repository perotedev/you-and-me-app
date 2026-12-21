# quick-add-photos Specification

## Purpose

Adding photos first from Home or the Gallery, then choosing where they go: an existing moment or
milestone suggested by the photos' date, another existing entry, or a new moment or
milestone.

## Requirements

### Requirement: Photos first from Home or the Gallery

Choosing the "+" button on Home or on the Photos tab SHALL open the device's file chooser
at once, which offers the gallery, the camera and files. The member SHALL pick up to 100
photos, or take one. Nothing SHALL be stored before a destination is chosen.

The photos SHALL be prepared on the device as for a moment: compressed, with a
thumbnail, and keeping only the date taken from their EXIF. The location a photo was taken
MAY be read on the device only to group the photos into suggested moments; it SHALL NOT
be sent or stored.

Cancelling the file chooser, or removing every picked photo, SHALL return to the screen it
started from without changes.

#### Scenario: Picking photos
- **GIVEN** a member on Home
- **WHEN** they choose "+" and pick three photos
- **THEN** the app shows the three photos and asks where they go

#### Scenario: Taking a photo
- **GIVEN** a member on Home with a phone
- **WHEN** they choose "+", then the camera in the file chooser, and take a picture
- **THEN** the app shows the photo and asks where it goes

#### Scenario: Cancelling
- **GIVEN** a member who chose "+" on Home
- **WHEN** they close the file chooser without picking
- **THEN** they are back on Home and nothing was added

#### Scenario: From the Gallery
- **GIVEN** a member on the Photos tab
- **WHEN** they choose "+" and pick two photos
- **THEN** the app asks where the two photos go, as from Home

#### Scenario: Many photos
- **GIVEN** a member on Home
- **WHEN** they choose "+" and pick 80 photos
- **THEN** the app prepares the 80 photos and asks where they go

### Requirement: Destination suggested by date

After the photos are picked, the app SHALL ask where they go. The choices SHALL appear
in this order:

1. "Split into N moments", only when the photos form more than one group (see
   `suggested-moments`).
2. Suggestions: up to three existing moments or milestones of the couple whose date
   matches the date of at least one photo. For a moment, its date or any day of its
   period matches. Entries matching more of the photos come first, then the newest.
3. "New moment".
4. "New milestone".
5. "Another moment or milestone": all the couple's moments and milestones, newest first,
   searchable by name.

A photo's date SHALL be the day it was taken, in the device's time zone. When no photo
has a date taken, or no entry matches, no suggestion SHALL be shown.

#### Scenario: Matching moment
- **GIVEN** a couple with the moment "Picnic" on 2024-03-10 and three photos taken on 2024-03-10
- **WHEN** the member reaches the destination choice
- **THEN** "Picnic" is suggested first

#### Scenario: Period and milestone
- **GIVEN** the moment "Beach week" from 2024-04-01 to 2024-04-05, the milestone "Proposal" on 2024-04-03, and two photos taken on 2024-04-03
- **WHEN** the member reaches the destination choice
- **THEN** both "Proposal" and "Beach week" are suggested

#### Scenario: Photos without a date
- **GIVEN** photos with no date taken, such as screenshots
- **WHEN** the member reaches the destination choice
- **THEN** no suggestion is shown, and "New moment", "New milestone" and "Another moment or milestone" are offered

#### Scenario: Searching
- **GIVEN** a couple with forty moments and milestones
- **WHEN** the member chooses "Another moment or milestone" and types "wed"
- **THEN** only the entries whose name contains "wed" are listed, ignoring case and accents

#### Scenario: Photos from several days
- **GIVEN** photos taken on 2024-03-10 and on 2024-03-12
- **WHEN** the member reaches the destination choice
- **THEN** "Split into 2 moments" is offered first, and the other choices still follow

### Requirement: Adding to an existing entry

Choosing an existing moment or milestone SHALL upload the photos to it, with progress per
photo and a retry for failed photos, under the same quota and storage rules as moment
photos. When every photo is stored, the app SHALL open that moment or milestone.

#### Scenario: Adding to a suggested moment
- **GIVEN** a member with three photos and "Picnic" suggested
- **WHEN** they choose "Picnic"
- **THEN** the three photos upload, and "Picnic" opens showing them along with its earlier photos

#### Scenario: Not enough space
- **GIVEN** a couple storing in Supabase with less space left than the photos need
- **WHEN** the member chooses a destination
- **THEN** nothing is uploaded, the app says the space is full, and the photos stay picked so another try is possible later

#### Scenario: Failed photo
- **GIVEN** three photos uploading to a milestone and the connection drops during the third
- **WHEN** the connection returns and the member retries
- **THEN** only the third photo is sent again, and the milestone opens with three new photos

### Requirement: Creating a new entry with the photos

"New moment" and "New milestone" SHALL show the matching form with the picked photos
attached. The date SHALL start on the earliest date the photos were taken, or today when
no photo has a date taken. Saving SHALL create the entry, upload the photos to it, and
open it. Until it is saved, the member SHALL be able to remove a picked photo.

#### Scenario: New milestone with photos
- **GIVEN** two photos taken on 2019-09-07
- **WHEN** the member chooses "New milestone", picks "Wedding" and saves
- **THEN** a "Wedding" milestone on 2019-09-07 is created with the two photos, and its screen opens

#### Scenario: New moment without a photo date
- **GIVEN** a photo without a date taken
- **WHEN** the member chooses "New moment"
- **THEN** the form's date starts on today

#### Scenario: Invalid form
- **GIVEN** a member on "New moment" with photos and an empty title
- **WHEN** they save
- **THEN** the title error is shown, nothing is created, and the photos stay attached

### Requirement: Leaving the quick add

Before the photos are uploaded, leaving the quick add (closing it or going back) SHALL
discard the picked photos without storing anything. Once the upload has started, leaving
SHALL keep the photos that were already stored in their entry.

#### Scenario: Closing before choosing
- **GIVEN** a member on the destination choice with three photos
- **WHEN** they close it
- **THEN** they are back on the screen they started from, and no photo was stored and no space used

### Requirement: Only members use the quick add

Only a member of a couple SHALL be able to see the couple's moments and milestones in the
destination choice and to add photos to them. A person of another couple, a former partner
who left, and a signed-out person MUST NOT list or add photos to the couple's entries.

#### Scenario: Another couple's entry
- **GIVEN** a signed-in person of another couple who knows the id of a moment or milestone of this couple
- **WHEN** they request to upload photos to it
- **THEN** the request is refused and nothing is reserved or stored

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests to upload photos to any moment or milestone
- **THEN** the request is refused
