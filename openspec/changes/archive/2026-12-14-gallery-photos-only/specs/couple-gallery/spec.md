# Spec Delta

## REMOVED Requirements

### Requirement: Gallery tab with photos and moments
**Reason**: The Story tab already lists every moment and milestone; the switch repeated it.
**Migration**: Moments are reached from the Story tab and from Home's "See all".

## ADDED Requirements

### Requirement: Gallery tab

The Gallery tab SHALL open directly on the couple's photos, with no switch between views.
Under its title it SHALL show the storage summary: the space used and the quota while
the couple stores photos in Supabase Storage, or that photos are kept in the connected
Google Drive otherwise. Moments and milestones are listed in the Story tab, not here.

#### Scenario: Opening the tab
- **GIVEN** a member of a couple with photos
- **WHEN** they choose the Gallery tab
- **THEN** the couple's photos are shown, with no "Photos | Moments" switch

#### Scenario: Storage summary
- **GIVEN** a couple using 12 MB of Supabase Storage
- **WHEN** a member opens the Gallery tab
- **THEN** they see that 12 MB of 50 MB are used, above the photos

#### Scenario: Another couple
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Gallery tab
- **THEN** he sees only his own couple's photos and storage summary

## MODIFIED Requirements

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
