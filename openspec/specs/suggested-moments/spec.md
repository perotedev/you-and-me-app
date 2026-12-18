# suggested-moments Specification

## Purpose

Groups the photos picked in the quick add into suggested moments by date and place, on the device, so a couple can save many photos as moments in a few taps.

## Requirements

### Requirement: Grouping picked photos

The app SHALL group the photos picked in the quick add on the device, without AI and
without sending anything.

The groups are built as follows:
- Photos with a date taken are ordered by it and grouped by the day they were taken, in
  the device's time zone.
- Within a day, a new group SHALL start when a photo was taken more than 50 km from the
  group's last photo with a known location. Photos without a location stay in the
  current group.
- Photos without a date taken SHALL form one last group, "No date".

Groups SHALL be ordered oldest first, with the "No date" group last. When the photos make a
single group, no split SHALL be offered.

#### Scenario: Two days
- **GIVEN** three photos taken on 2024-03-10 and two on 2024-03-12
- **WHEN** the member reaches the destination choice
- **THEN** "Split into 2 moments" is offered, with 3 photos on 2024-03-10 and 2 on 2024-03-12

#### Scenario: Two places on the same day
- **GIVEN** two photos taken in São Paulo in the morning of 2024-05-01 and two in Santos, about 60 km away, that afternoon
- **WHEN** the member reaches the destination choice
- **THEN** "Split into 2 moments" is offered, both groups on 2024-05-01

#### Scenario: Same day, no location
- **GIVEN** four photos taken on 2024-05-01 with no location
- **WHEN** the member reaches the destination choice
- **THEN** no split is offered

#### Scenario: Photos without a date
- **GIVEN** two photos taken on 2024-03-10 and one screenshot without a date taken
- **WHEN** the member chooses "Split into 2 moments"
- **THEN** the groups are 2024-03-10 with 2 photos, then "No date" with 1 photo

### Requirement: Reviewing the groups

Choosing "Split into N moments" SHALL show each group with:
- its photos;
- its day, or its period when it spans several days;
- its number of photos;
- its destination.

The destination SHALL start as a new moment with an empty title. When an existing moment
or milestone of the couple matches the group's days (as in the quick add's suggestions),
the best match SHALL be offered as an alternative destination for that group.

For each group, the member SHALL be able to:
- type the new moment's title;
- choose the offered existing entry, or go back to a new moment;
- join the group with the one before it, which merges the photos and makes the period run
  from the earliest to the latest day;
- leave the group out, so its photos are not added.

Going back from the review SHALL return to the destination choice with every photo still
picked.

#### Scenario: Joining a trip
- **GIVEN** groups for 2024-04-01, 2024-04-02 and 2024-04-03
- **WHEN** the member joins 2024-04-02 with the group before it, then 2024-04-03 with the group before it
- **THEN** one group remains, from 2024-04-01 to 2024-04-03, with all the photos

#### Scenario: Existing moment offered
- **GIVEN** the couple's moment "Picnic" on 2024-03-10 and a group of photos from 2024-03-10
- **WHEN** the review is shown
- **THEN** that group offers "Picnic" as its destination instead of a new moment

#### Scenario: Leaving a group out
- **GIVEN** three groups in the review
- **WHEN** the member leaves the second group out and saves
- **THEN** only the first and third groups are added, and the second group's photos are not stored

#### Scenario: Missing title
- **GIVEN** a group whose destination is a new moment with an empty title
- **WHEN** the member saves
- **THEN** that group shows the title error, and nothing is created or uploaded

#### Scenario: Every group left out
- **GIVEN** a review where the member left every group out
- **WHEN** they look at the save button
- **THEN** it is disabled

### Requirement: Creating the suggested moments

Saving the review SHALL first check that the couple's storage has room for every photo
kept. When the couple stores in Supabase and the photos need more space than is left, the
app SHALL say the space is full and create nothing.

Otherwise, for each kept group, oldest first, the app SHALL:
1. create its new moment when its destination is a new moment. The date is the group's
   first day, the end of the period is its last day when it spans several days, and the
   language is the member's app language. The "No date" group starts on today.
2. upload its photos to its destination, with progress per photo.

When every photo is stored, the Story tab SHALL open. When a photo fails, the review
SHALL stay open, showing which groups have photos that were not stored and a retry. A
retry SHALL send only the photos that failed, to the same destinations, without creating
any moment twice.

#### Scenario: Two new moments
- **GIVEN** a review with "Beach" for 2024-04-01 to 2024-04-03 (9 photos) and "Dinner" for 2024-04-10 (2 photos)
- **WHEN** the member saves
- **THEN** the moments "Beach" from 2024-04-01 to 2024-04-03 and "Dinner" on 2024-04-10 are created with their photos, and the Story tab opens showing them

#### Scenario: Group added to an existing moment
- **GIVEN** a group from 2024-03-10 with "Picnic" chosen and another group with the title "Park"
- **WHEN** the member saves
- **THEN** the first group's photos are added to "Picnic", only "Park" is created, and the Story tab opens

#### Scenario: Not enough space
- **GIVEN** a couple storing in Supabase with 5 MB left and kept photos needing 30 MB
- **WHEN** the member saves
- **THEN** the app says the space is full, no moment is created, and the review stays open with every photo

#### Scenario: Failed photo
- **GIVEN** two groups uploading and the connection drops during a photo of the second group
- **WHEN** the connection returns and the member retries
- **THEN** only the failed photo is sent again to the second group's moment, no moment is created twice, and then the Story tab opens

#### Scenario: Leaving during the upload
- **GIVEN** a review whose first group is stored and whose second group is uploading
- **WHEN** the member closes the quick add
- **THEN** the first group's moment and photos are kept

### Requirement: The location stays on the device

The location a photo was taken SHALL be used only on the device to group the photos. It
MUST NOT be sent to the server, stored with the moment or the photo, or shown. Stored photo
files SHALL carry no EXIF, as before.

#### Scenario: Stored photo has no location
- **GIVEN** a photo with a GPS position added through "Split into N moments"
- **WHEN** a partner shares or downloads the stored photo
- **THEN** the file has no location, and the upload request carried only its size, dimensions and date taken

### Requirement: Only members create suggested moments

The groups SHALL offer only the couple's own moments and milestones, and every moment
and upload created from the review SHALL be refused for anyone who is not a member of the
couple. A person of another couple, a former partner who left, and a signed-out person
MUST NOT create moments in the couple or add photos to its entries this way.

#### Scenario: Another couple's moment
- **GIVEN** a signed-in person of another couple who knows the id of a moment of this couple
- **WHEN** they request to upload a group's photos to it
- **THEN** the request is refused and nothing is reserved or stored

#### Scenario: Former partner
- **GIVEN** a former partner who left the couple
- **WHEN** they request to create a moment in the couple
- **THEN** the request is refused and nothing is created

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests to create a moment or upload photos
- **THEN** the request is refused
