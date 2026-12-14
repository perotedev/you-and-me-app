# couple-gallery Specification

## Purpose

One place with every photo of the couple, from moments and milestones, where each photo
tells which moment or milestone it belongs to and in which chapter of their story it was.

## Requirements

### Requirement: Gallery tab with photos and moments

The Gallery tab SHALL open on a switch with two views, "Photos" and "Moments", each with
a translated label and announced as selected to screen readers. "Photos" SHALL be
selected first. "Moments" SHALL show the moments list as the Moments tab did: covers,
titles, dates, photo counts and the storage summary. The switch SHALL keep its choice
while the app is open, also after opening a photo or moment and coming back.

#### Scenario: Opening the tab
- **GIVEN** a member of a couple with photos
- **WHEN** they choose the Gallery tab
- **THEN** the "Photos" view opens with the couple's photos

#### Scenario: Switching to moments
- **GIVEN** a member on the Gallery tab
- **WHEN** they choose "Moments"
- **THEN** the moments list is shown, and coming back from a moment keeps "Moments" selected

### Requirement: All the couple's photos

"Photos" SHALL show every stored photo of the couple, from moments and milestones, as a
grid of square thumbnails:

- Newest first by the date the photo was taken. A photo without that date, such as a
  screenshot, is placed by when it was added to the app.
- Grouped under headings by month and year, in the app language.
- Loaded in pages as the member scrolls, so a large gallery opens fast.
- Each thumbnail shows the skeleton placeholder while it loads.
- A photo kept in a disconnected Google Drive shows its thumbnail as elsewhere.
- With no photos, the view SHALL say so and point to the "+" button.

#### Scenario: Photos from moments and milestones
- **GIVEN** a couple with a moment of three photos and a milestone of two photos
- **WHEN** a member opens "Photos"
- **THEN** five thumbnails are shown, newest taken first, under their month headings

#### Scenario: Many photos
- **GIVEN** a couple with 500 photos
- **WHEN** a member opens "Photos" and scrolls to the bottom
- **THEN** the first photos appear without waiting for all 500, and older photos load as they scroll

#### Scenario: No photos
- **GIVEN** a couple with no photos
- **WHEN** a member opens "Photos"
- **THEN** a message says there are no photos yet and how to add them with "+"

### Requirement: Opening a photo and where it belongs

Choosing a thumbnail SHALL open the full-screen photo viewer, which moves through all the
photos of the gallery in the same order, with zoom, sharing and deleting as for a
moment's photos. The viewer SHALL show where the current photo belongs:

- The name of its moment or milestone and that entry's date or period.
- Its chapter: the chapter covering the entry's date by the timeline's rule, or "Before
  the first chapter".
- The date it was taken, when known.

Choosing the moment or milestone SHALL open that entry's screen. Choosing the chapter
SHALL open the Story tab.

#### Scenario: Photo of a moment
- **GIVEN** a photo of the moment "Picnic" on 2024-03-10, in the "Dating" chapter
- **WHEN** a member opens it from the gallery
- **THEN** the viewer shows "Picnic", March 10, 2024 and "Dating", and choosing "Picnic" opens that moment

#### Scenario: Photo of a milestone
- **GIVEN** a photo of the milestone "Wedding" on 2019-09-07, in the "Married" chapter
- **WHEN** a member opens it from the gallery
- **THEN** the viewer shows "Wedding", September 7, 2019 and "Married", and choosing "Wedding" opens the milestone

#### Scenario: Before the first chapter
- **GIVEN** a photo of a moment dated before the couple's first chapter
- **WHEN** a member opens it
- **THEN** the viewer shows "Before the first chapter" as its chapter

#### Scenario: Chapter moved
- **GIVEN** a photo shown in the "Dating" chapter
- **WHEN** a member adds an "Engaged" chapter starting before the photo's moment, and opens the photo again
- **THEN** the viewer shows "Engaged"

#### Scenario: Deleting from the gallery
- **GIVEN** a member viewing a photo from the gallery
- **WHEN** they delete it and confirm
- **THEN** it is gone from the gallery and from its moment or milestone, and the viewer moves to the next photo

### Requirement: Only members see the gallery

The gallery SHALL list only the photos of the member's own couple. A person of another
couple, a former partner who left, and a signed-out person MUST NOT list, open or learn
where any of the couple's photos belong.

#### Scenario: Another couple
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Gallery
- **THEN** he sees only his own couple's photos

#### Scenario: Former partner
- **GIVEN** a person who left a couple
- **WHEN** they request that couple's photos
- **THEN** nothing is returned

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests any couple's photos
- **THEN** nothing is returned
