## MODIFIED Requirements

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
