# couple-moments Specification

## Purpose

Let a couple keep the moments of their life together, each with a title, when it happened,
where and what happened, in the language it was written in, so photos and later features
(timeline, AI, search) have something to belong to.

## Requirements

### Requirement: Moment details
A moment SHALL have a title (1 to 120 characters after trimming), the date it happened, an optional end date for a period, an optional place (up to 120 characters) and an optional description (up to 2000 characters). Dates MUST NOT be in the future, and an end date MUST NOT be before the start date. Invalid input MUST NOT be saved and the form SHALL say what to fix in the app language.

#### Scenario: One-day moment
- **GIVEN** a member of a couple
- **WHEN** they create "Dinner at Lume" on 2024-06-12 with place "Porto"
- **THEN** the couple has the moment with that title, date and place

#### Scenario: Period
- **GIVEN** a member of a couple
- **WHEN** they create "Trip to Chile" from 2024-01-03 to 2024-01-15
- **THEN** the moment is shown with that period

#### Scenario: Invalid moment
- **GIVEN** the new-moment form
- **WHEN** the title is blank, a date is in the future, or the end date is before the start date
- **THEN** nothing is saved and the form says what to fix

### Requirement: Moment language
A moment SHALL store its language (en, pt-BR or es). It SHALL default to the author's app language when the moment is created, and the author MAY choose another of the three before saving.

#### Scenario: Default language
- **GIVEN** a member using the app in Portuguese
- **WHEN** they create a moment without changing the language
- **THEN** the moment's language is pt-BR

#### Scenario: Chosen language
- **GIVEN** a member using the app in Portuguese
- **WHEN** they choose English and create the moment
- **THEN** the moment's language is en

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

### Requirement: Members manage moments
Either member of a couple SHALL be able to create, view, edit and delete its moments, deletion only after confirming; deleting a moment SHALL delete its photos. Moments SHALL be visible only to the members of their couple and MUST be deleted with the couple's space. Anyone else, including a person from another couple, a former partner who left, and a signed-out caller, MUST NOT read, create, change or delete them.

#### Scenario: Partner sees the moment
- **GIVEN** Ana created a moment in the couple she shares with Bia
- **WHEN** Bia opens the moments list
- **THEN** she sees Ana's moment

#### Scenario: Partner edits the moment
- **GIVEN** Ana created a moment in the couple she shares with Bia
- **WHEN** Bia edits its place and saves
- **THEN** Ana sees the new place the next time she opens the moment

#### Scenario: Deleting a moment
- **GIVEN** a moment with three photos
- **WHEN** a member deletes it and confirms
- **THEN** the moment and its three photos are gone and their space is freed

#### Scenario: Outsider
- **GIVEN** a person from another couple
- **WHEN** they try to read, create, change or delete the couple's moments
- **THEN** nothing is returned or changed

#### Scenario: Former partner
- **GIVEN** a person who left the couple
- **WHEN** they try to edit one of its moments
- **THEN** nothing is changed

### Requirement: Editing a moment
Either member of a couple SHALL be able to edit a moment's title, date or period, place, description and language, with the same rules as creating one. Clearing the place or the description SHALL remove it, and turning a period into a single day SHALL remove the end date. Invalid input MUST NOT be saved and the form SHALL say what to fix in the app language. Cancelling SHALL leave the moment unchanged.

#### Scenario: Fixing the title and date
- **GIVEN** Ana and Bia's moment "Dinr at Lume" on 2024-06-21
- **WHEN** Bia edits it to "Dinner at Lume" on 2024-06-12 and saves
- **THEN** the moment shows "Dinner at Lume" on 2024-06-12, and the moments list shows it in its new place by date

#### Scenario: Period to single day
- **GIVEN** a moment from 2024-01-03 to 2024-01-15
- **WHEN** a member turns off "It lasted several days" and saves
- **THEN** the moment is shown on 2024-01-03 only, with no end date

#### Scenario: Clearing the place
- **GIVEN** a moment with place "Porto"
- **WHEN** a member empties the place and saves
- **THEN** the moment has no place

#### Scenario: Invalid edit
- **GIVEN** a member editing a moment
- **WHEN** the title is blank, a date is in the future, or the end date is before the start date
- **THEN** nothing is saved, the moment keeps its previous details and the form says what to fix

#### Scenario: Cancel
- **GIVEN** a member who changed the title in the edit form
- **WHEN** they cancel
- **THEN** the moment keeps its previous title

### Requirement: What an edit cannot change
Editing a moment MUST NOT change its couple, its author or its creation time. When both members save the same moment, the last save SHALL win.

#### Scenario: Moving a moment to another couple
- **GIVEN** a member of two different couples over time, or a crafted request
- **WHEN** they try to change a moment's couple or author
- **THEN** the change is refused and the moment stays in its couple

#### Scenario: Both partners save
- **GIVEN** Ana and Bia editing the same moment at the same time
- **WHEN** Ana saves the title "Lume" and then Bia saves the title "Dinner at Lume"
- **THEN** the moment's title is "Dinner at Lume"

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
