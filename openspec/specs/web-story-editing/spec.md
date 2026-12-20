# web-story-editing Specification

## Purpose

Lets the couple add, edit and delete their story (chapters, milestones and moments) in the
web app, following the same rules as the app's `couple-chapters`, `couple-milestones`,
`couple-moments` and `couple-timeline` specs.

## Requirements

### Requirement: Add menu on the Story tab

The Story tab SHALL show one floating "+" button above the tab bar, labelled "Add to the
story", that opens a menu with "Chapter" and "Milestone". Choosing one SHALL close the menu
and open that form. Each chapter on the timeline SHALL offer "Add milestone" and "Add
moment", opening the form with the chapter's start date.

#### Scenario: Add a chapter from the menu
- **GIVEN** a member on the Story tab
- **WHEN** they tap "+" and choose "Chapter"
- **THEN** the menu closes and the new chapter form opens

#### Scenario: Close without choosing
- **GIVEN** the add menu is open
- **WHEN** the member taps "+" again, taps outside the menu or presses Esc
- **THEN** the menu closes and no form opens

#### Scenario: Add a moment inside a chapter
- **GIVEN** a "dating" chapter that started on 2021-03-10
- **WHEN** a member chooses "Add moment" on that chapter
- **THEN** the new moment form opens dated 2021-03-10, and the member can change the date

#### Scenario: Last entry stays visible
- **GIVEN** a story longer than the screen
- **WHEN** the member scrolls to the end
- **THEN** the last entry is fully visible above the "+" button

### Requirement: Chapter form

The web app SHALL let a member create and edit a chapter with its type, an optional name
and its start date, and delete it after confirming, with the rules of `couple-chapters`.
A refused save SHALL keep the form and show the reason in the member's language.

#### Scenario: New chapter
- **GIVEN** a couple with "dating" from 2021-03-10
- **WHEN** a member saves an "engaged" chapter starting on 2024-12-24
- **THEN** the Story shows "dating" until 2024-12-23 and "engaged" as the current chapter

#### Scenario: Two chapters on one date
- **GIVEN** a chapter starting on 2024-12-24
- **WHEN** a member saves another chapter starting on 2024-12-24
- **THEN** nothing is saved and the form says that a chapter already starts on that date

#### Scenario: Delete after confirming
- **GIVEN** a member editing the "living together" chapter
- **WHEN** they choose Delete and confirm
- **THEN** the chapter is gone and the previous chapter lasts until the next one starts

#### Scenario: Delete cancelled
- **GIVEN** the delete confirmation of a chapter
- **WHEN** the member cancels
- **THEN** the chapter is unchanged and the form stays open

### Requirement: Milestone form

The web app SHALL let a member create and edit a milestone with its type, an optional name,
its date and an optional note (up to 280 characters), and delete it after confirming, with
the rules of `couple-milestones`. A listed type already used SHALL NOT be offered again.

#### Scenario: New milestone
- **GIVEN** a couple without a "first trip" milestone
- **WHEN** a member saves "first trip" on 2022-07-02
- **THEN** it appears in the chapter whose period contains 2022-07-02

#### Scenario: Type already used
- **GIVEN** a couple with a "wedding" milestone
- **WHEN** a member opens the new milestone form
- **THEN** "wedding" is not offered, and "custom" still is

#### Scenario: Note too long
- **GIVEN** the milestone form
- **WHEN** a member saves a note of 281 characters
- **THEN** nothing is saved and the note shows the length error

#### Scenario: Deleting a milestone with photos
- **GIVEN** the milestone "Wedding" with three photos
- **WHEN** a member deletes it after confirming
- **THEN** the milestone and its three photos are gone and their space is freed

### Requirement: Moment form

The web app SHALL let a member create and edit a moment with a title (1 to 120 characters),
a date or a period, an optional place (up to 120), an optional description (up to 2000) and
a language, with the rules of `couple-moments`. A new moment SHALL start in the member's
app language.

#### Scenario: New moment
- **GIVEN** a member on the new moment form
- **WHEN** they save "Picnic" on 2025-04-12 at "Ibirapuera"
- **THEN** the moment screen of "Picnic" opens, and the Story shows it in its chapter

#### Scenario: Period
- **GIVEN** the moment form
- **WHEN** a member turns on "period" and sets an end before the start
- **THEN** nothing is saved and the end date shows its error

#### Scenario: Empty title
- **GIVEN** the moment form
- **WHEN** a member saves with only spaces in the title
- **THEN** nothing is saved and the title shows the required error

#### Scenario: Clearing optional fields
- **GIVEN** a moment with a place and a description
- **WHEN** a member clears both and saves
- **THEN** the moment has no place and no description

### Requirement: Entry screens

Choosing a moment or a milestone on the Story, the Home or the gallery SHALL open its
screen. It SHALL show the name, the date or period, the chapter, the place, description or
note, and the photos as thumbnails that open the photo viewer. It SHALL offer "Edit",
"Delete" (after confirming) and "Back".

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

### Requirement: Changes show at once

After a member saves or deletes a chapter, milestone or moment, the Home, the Story and the
gallery SHALL show the change without reloading the page. The partner's changes SHALL show
when the app is opened again or comes back to the front.

#### Scenario: Own change
- **GIVEN** a member who changes the date of "First dinner" from 2021-03-10 to 2025-01-05
- **WHEN** they go back to the Story
- **THEN** "First dinner" is in the chapter of 2025-01-05

#### Scenario: Partner's change
- **GIVEN** Ana with the web app open in the background while Bia adds "Picnic"
- **WHEN** Ana brings the app back to the front
- **THEN** "Picnic" appears in its chapter

### Requirement: Only members change the story

Every add, edit and delete SHALL run under the member's session, through the same access
rules as the app. A person who is not a member of the couple SHALL NOT read or change its
chapters, milestones or moments from the web app.

#### Scenario: Another couple's moment
- **GIVEN** Cid, a member of another couple, who opens the address of Ana's moment
- **WHEN** the screen loads
- **THEN** it says the moment does not exist and shows nothing of it

#### Scenario: Former partner
- **GIVEN** a person who left Ana's couple and still has a form open
- **WHEN** they save it
- **THEN** nothing is saved and the form shows an error

#### Scenario: Signed out
- **GIVEN** a signed-out person who opens a moment's edit address
- **WHEN** the app loads
- **THEN** they are sent to sign-in and nothing of the moment is loaded
