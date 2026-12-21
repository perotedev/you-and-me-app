## MODIFIED Requirements

### Requirement: Moments list
The couple's moments SHALL be listed in the Story tab's timeline, newest first inside each chapter, each with its title, date or period, and a thumbnail of its first photo when it has photos. Home SHALL show the covers of the three latest moments that have photos, each opening its moment, and SHALL show no covers when no moment has photos.

#### Scenario: Newest first
- **GIVEN** moments on 2023-02-14 and 2024-06-12 in the same chapter
- **WHEN** a member opens the Story tab
- **THEN** the 2024-06-12 moment is shown first

#### Scenario: See all from Home
- **GIVEN** a member on Home whose couple has five moments with photos
- **WHEN** they look below the Today card and choose the first cover
- **THEN** the covers of the three latest moments are shown, and the chosen moment opens

#### Scenario: No moments
- **GIVEN** a couple with no moments that have photos
- **WHEN** a member opens Home
- **THEN** no moment covers are shown

#### Scenario: Another couple's moments
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Story tab
- **THEN** none of Ana's couple's moments are listed

## ADDED Requirements

### Requirement: Moment screen

Choosing a moment on the Story tab, the Home, the gallery, a celebration or a search result
SHALL open the moment's screen. The screen SHALL show:
- the title, the date or period, the chapter, the place and the description;
- the photos as thumbnails that open the photo viewer;
- "Add photo", "Edit", "Delete" (after confirming) and "Back".

A moment that no longer exists SHALL show a message and offer going back to the Story.

#### Scenario: Open from the Story
- **GIVEN** the moment "Beach week" with five photos
- **WHEN** a member chooses it on the Story tab
- **THEN** its screen shows the title, the period, the chapter, the description and five thumbnails

#### Scenario: Photo from the screen
- **GIVEN** a moment screen with photos
- **WHEN** the member taps the third thumbnail
- **THEN** the photo viewer opens on the third photo

#### Scenario: Back
- **GIVEN** a moment screen opened from the Story
- **WHEN** the member chooses "Back"
- **THEN** the Story shows again where it was

#### Scenario: Deleted meanwhile
- **GIVEN** a moment the partner deleted
- **WHEN** the member opens its address
- **THEN** the screen says the moment no longer exists and offers going back to the Story

#### Scenario: Another couple's moment
- **GIVEN** Cid, a member of another couple, who opens the address of Ana's moment
- **WHEN** the screen loads
- **THEN** it says the moment does not exist and shows nothing of it
