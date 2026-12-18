## MODIFIED Requirements

### Requirement: Photos first from Home or the Gallery

Choosing the "+" button on Home or on the Gallery tab SHALL ask where the photos come
from: the gallery (or the computer on web) or the camera. The member SHALL pick up to 100
photos, or take one.

The photos SHALL be prepared on the device as for a moment: compressed, with a
thumbnail, and keeping only the date taken from their EXIF. The location a photo was taken
MAY be read on the device only to group the photos into suggested moments; it SHALL NOT
be sent or stored.

Cancelling the source choice or the picker SHALL return to the screen it started from
without changes.

#### Scenario: Picking photos
- **GIVEN** a member on Home
- **WHEN** they choose "+", then the gallery, and pick three photos
- **THEN** the app shows the three photos and asks where they go

#### Scenario: Taking a photo
- **GIVEN** a member on Home with a phone
- **WHEN** they choose "+", then the camera, allow it and take a picture
- **THEN** the app shows the photo and asks where it goes

#### Scenario: Cancelling
- **GIVEN** a member who chose "+" on Home
- **WHEN** they close the source choice, or close the picker without picking
- **THEN** they are back on Home and nothing was added

#### Scenario: From the Gallery
- **GIVEN** a member on the Gallery tab
- **WHEN** they choose "+" and pick two photos
- **THEN** the app asks where the two photos go, as from Home

#### Scenario: Many photos
- **GIVEN** a member on Home
- **WHEN** they choose "+", then the gallery, and pick 80 photos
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
