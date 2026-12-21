## MODIFIED Requirements

### Requirement: Moving between photos
Opening a photo in the gallery or on a moment's or milestone's screen SHALL show it full screen over the page, in a viewer of the photos of that same list, in its order, starting at the opened photo, with its position ("2 of 5"). A member SHALL be able to go to the next and previous photo by swiping on a touch screen, with buttons and with the keyboard's arrow keys. The viewer SHALL stop at the first and last photo (no wrap-around) and SHALL close with its close button or Esc, returning to the same place. While the full photo loads, its thumbnail SHALL stay visible with a skeleton.

#### Scenario: Swiping to the next photo
- **GIVEN** a moment with five photos and the second one open
- **WHEN** the member swipes left
- **THEN** the third photo is shown and the position reads "3 of 5"

#### Scenario: Last photo
- **GIVEN** the last photo of a moment open
- **WHEN** the member swipes left or presses the right arrow key
- **THEN** the last photo stays on screen

#### Scenario: Keyboard on web
- **GIVEN** the viewer open at the first of three photos
- **WHEN** the member presses the right arrow key twice and then Escape
- **THEN** the third photo is shown and then the viewer closes, back at the same place in
  the page

### Requirement: Sharing a photo
A member SHALL be able to share the photo on screen. The browser's share sheet SHALL receive the photo file itself when the browser can share files; otherwise the photo SHALL be downloaded as a JPEG file. The shared file SHALL be the stored photo, without EXIF or location. The app SHALL NOT share a link to the photo.

#### Scenario: Sharing on the phone
- **GIVEN** a member viewing a photo in the installed app on Android
- **WHEN** they tap "Share" and pick a messaging app
- **THEN** the messaging app receives a JPEG image of that photo, not a link

#### Scenario: Web without file sharing
- **GIVEN** a member viewing a photo in a desktop browser that cannot share files
- **WHEN** they choose "Share"
- **THEN** the photo is downloaded as a JPEG file

#### Scenario: Share fails
- **GIVEN** a member with no connection viewing a photo already on screen
- **WHEN** they choose "Share"
- **THEN** the app says the photo could not be shared and the viewer stays open

## REMOVED Requirements

### Requirement: Zooming a photo
**Reason**: Pinch and double-tap zoom were part of the Expo app's gallery. The web viewer does not zoom; the browser's own zoom is used for now.
**Migration**: Bringing zoom back to the web viewer is a follow-up of this change.
