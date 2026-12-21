# couple-gallery Specification

## Purpose

One place with every photo of the couple, from moments and milestones, where each photo
tells which moment or milestone it belongs to and in which chapter of their story it was.

## Requirements

### Requirement: All the couple's photos

"Photos" SHALL show every stored photo of the couple, from moments and milestones, as a
grid of square thumbnails:

- Newest first by the date of the photo's moment or milestone, using the start date of a
  moment that lasted several days. Only a photo without such a date is placed by when it
  was added to the app.
- Photos of the same date: the latest taken first; photos without a taken date by when
  they were added, latest first.
- Grouped under headings by month and year of that same date, in the app language.
- Loaded in pages as the member scrolls, so a large gallery opens fast.
- Each thumbnail shows the skeleton placeholder while it loads.
- A photo kept in a disconnected Google Drive shows its thumbnail as elsewhere.
- With no photos, the view SHALL say so and point to the "+" button.

#### Scenario: Photos from moments and milestones
- **GIVEN** a couple with a moment of three photos and a milestone of two photos
- **WHEN** a member opens "Photos"
- **THEN** five thumbnails are shown, ordered by their moment's or milestone's date, under their month headings

#### Scenario: Added today to an older moment
- **GIVEN** the moment "Dinner in June" on 2024-06-12 and the moment "Picnic" on 2024-08-03, each with a photo, and a photo added today to "Dinner in June"
- **WHEN** a member opens "Photos"
- **THEN** the photo of "Picnic" comes first, and both photos of "Dinner in June" follow under "June 2024"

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

### Requirement: Gallery tab

The Photos tab SHALL open directly on the couple's photos, under the title "Photos", with no
switch between views. Moments and milestones are listed in the Story tab, not here. The
space the photos use is shown in Settings, not on this tab.

#### Scenario: Opening the tab
- **GIVEN** a member of a couple with photos
- **WHEN** they choose the Photos tab
- **THEN** the couple's photos are shown, with no "Photos | Moments" switch

#### Scenario: Storage summary
- **GIVEN** a couple using 12 MB of the app's storage
- **WHEN** a member opens the Photos tab
- **THEN** the tab shows the photos without a storage summary, and Settings shows the 12 MB
  used

#### Scenario: Another couple
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Photos tab
- **THEN** he sees only his own couple's photos

#### Scenario: Tab without photos
- **GIVEN** a couple with no photos
- **WHEN** a member opens the Photos tab
- **THEN** it is titled "Photos", like its tab, and tells them to add the first photos
  with the "+", with no mention of a separate app
