# photo-gallery Specification

## Purpose

Let a member go through a moment's photos full screen like a phone's gallery: move between
photos, look closer at a detail, and send a photo to someone else.

## Requirements

### Requirement: Moving between photos
Opening a photo of a moment SHALL show it full screen in a gallery of all the moment's photos, in the moment's order, starting at the opened photo, with its position ("2 of 5"). A member SHALL be able to go to the next and previous photo by swiping on a touch screen, and with buttons and the keyboard's arrow keys on web. The gallery SHALL stop at the first and last photo (no wrap-around).

#### Scenario: Swiping to the next photo
- **GIVEN** a moment with five photos and the second one open
- **WHEN** the member swipes left
- **THEN** the third photo is shown and the position reads "3 of 5"

#### Scenario: Last photo
- **GIVEN** the last photo of a moment open
- **WHEN** the member swipes left or presses the right arrow key
- **THEN** the last photo stays on screen

#### Scenario: Keyboard on web
- **GIVEN** the gallery open on web at the first of three photos
- **WHEN** the member presses the right arrow key twice and then Escape
- **THEN** the third photo is shown and then the gallery closes

### Requirement: Zooming a photo
A member SHALL be able to zoom a photo up to 4 times its fitted size by pinching, and to zoom in and back out with a double tap (double click on web). A zoomed photo SHALL be movable by dragging, without going past its edges. While a photo is zoomed in, a swipe SHALL move inside the photo instead of changing photo. Changing photo SHALL reset the zoom.

#### Scenario: Double tap
- **GIVEN** a photo shown at its fitted size
- **WHEN** the member double-taps on it
- **THEN** the photo zooms in around that point, and a second double tap returns it to its fitted size

#### Scenario: Swipe while zoomed
- **GIVEN** a photo zoomed in to 3 times
- **WHEN** the member drags to the left
- **THEN** the view moves inside the same photo and the gallery does not change photo

### Requirement: Sharing a photo
A member SHALL be able to share the photo on screen. On Android and iOS the system share sheet SHALL receive the photo file itself. On web, the browser's share sheet SHALL receive the file when the browser can share files; otherwise the photo SHALL be downloaded as a JPEG file. The shared file SHALL be the stored photo, without EXIF or location. The app SHALL NOT share a link to the photo. A temporary copy made for sharing SHALL be deleted after the share sheet closes.

#### Scenario: Sharing on the phone
- **GIVEN** a member viewing a photo on Android
- **WHEN** they tap "Share" and pick a messaging app
- **THEN** the messaging app receives a JPEG image of that photo, not a link

#### Scenario: Web without file sharing
- **GIVEN** a member viewing a photo in a desktop browser that cannot share files
- **WHEN** they choose "Share"
- **THEN** the photo is downloaded as a JPEG file

#### Scenario: Share fails
- **GIVEN** a member with no connection viewing a photo already on screen
- **WHEN** they choose "Share"
- **THEN** the app says the photo could not be shared and the gallery stays open

### Requirement: Deleting from the gallery
"Delete photo" in the gallery SHALL apply to the photo on screen, after confirming. After the delete the gallery SHALL show the photo that took its place (the next one, or the previous one when the last photo was deleted) and SHALL close when no photo is left.

#### Scenario: Deleting the middle photo
- **GIVEN** a moment with three photos and the second one open in the gallery
- **WHEN** the member deletes it and confirms
- **THEN** the gallery shows what was the third photo and the position reads "2 of 2"

#### Scenario: Deleting the only photo
- **GIVEN** a moment with one photo open in the gallery
- **WHEN** the member deletes it and confirms
- **THEN** the gallery closes and the moment shows no photos

### Requirement: Access to the gallery
Only members of the couple SHALL be able to load, zoom or share the couple's photos; the gallery SHALL use the same short-lived links as the rest of the app.

#### Scenario: Outsider
- **GIVEN** a signed-in person who is not a member of the couple
- **WHEN** they open the address of one of the couple's moments
- **THEN** no photo is loaded and nothing can be shared
