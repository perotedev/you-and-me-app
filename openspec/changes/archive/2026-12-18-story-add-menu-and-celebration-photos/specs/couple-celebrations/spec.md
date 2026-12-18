# Spec Delta

## ADDED Requirements

### Requirement: A photo from the remembered day

A celebration that is not tied to a moment or milestone SHALL show a photo from the day it
remembers in place of its icon, on the Home "Today" card and on the Celebrations screen. A
chapter anniversary and the mesversário remember the chapter's start date, a round day
count the start of the first chapter, and the couple's day the same day in any year. A
photo SHALL be dated by its moment or milestone. While the photo loads it SHALL show the
loading placeholder.

#### Scenario: Photo from the day the dating began
- **GIVEN** a dating chapter that began on 18 November and a moment with photos on 18 November
- **WHEN** the mesversário is shown
- **THEN** it shows a photo from that moment

#### Scenario: Moment keeps its own cover
- **GIVEN** an "on this day" row for a moment with photos
- **WHEN** it is shown
- **THEN** it shows that moment's first photo, as before

#### Scenario: Photo cannot be loaded
- **GIVEN** a row whose photo link cannot be fetched
- **WHEN** the row is shown
- **THEN** it keeps a still placeholder in the photo's place and its text is unchanged

### Requirement: Nearest photo within 15 days

When no photo is from the remembered day, the row SHALL show a photo from the nearest date,
before or after it, up to 15 days away. With no photo within 15 days, the row SHALL keep
its icon. A moment that lasted several days SHALL count as every day of its period.

#### Scenario: Nearest photo
- **GIVEN** a dating chapter that began on 18 November, no photo on that day, and photos on 14 November and 30 November
- **WHEN** the mesversário is shown
- **THEN** it shows a photo from 14 November

#### Scenario: Fifteen days is the limit
- **GIVEN** the nearest photo to the remembered day is 16 days away
- **WHEN** the row is shown
- **THEN** it shows the icon

#### Scenario: Couple's day from another year
- **GIVEN** the couple's day is 12 June and the couple has a moment with photos on 10 June two years earlier
- **WHEN** the couple's day is shown
- **THEN** it shows a photo from that moment

#### Scenario: No photos yet
- **GIVEN** a couple without any photos
- **WHEN** a member opens the Home on their mesversário
- **THEN** the row shows the heart icon

### Requirement: Photo pick is stable for the day

When several photos are equally close to the remembered day, the row SHALL show one of them
picked at random, and SHALL show the same one every time it is shown on the same calendar
day of the device, including after the app restarts. The pick SHALL be made on the device
and SHALL NOT be stored.

#### Scenario: Same photo all day
- **GIVEN** a moment with several photos on the remembered day
- **WHEN** the member opens the Home in the morning and again in the evening
- **THEN** the row shows the same photo both times

#### Scenario: A photo is deleted
- **GIVEN** the photo shown for a date is deleted by either member
- **WHEN** the Home is shown again
- **THEN** the row shows another photo within 15 days, or the icon when none is left

### Requirement: Opening a date without its own entry

Tapping a row for a mesversário, a round day count or the couple's day SHALL open the
Gallery tab when the row shows a photo. A chapter anniversary SHALL keep opening the Story
tab, and a moment or milestone SHALL keep opening that entry. A row that shows only the
icon SHALL not open anything.

#### Scenario: Open the gallery from the mesversário
- **GIVEN** the mesversário row shows a photo
- **WHEN** the member taps it
- **THEN** the Gallery tab opens

#### Scenario: Chapter anniversary still opens the story
- **GIVEN** a chapter anniversary row with a photo
- **WHEN** the member taps it
- **THEN** the Story tab opens

#### Scenario: Icon only
- **GIVEN** a mesversário with no photo within 15 days of the chapter's start
- **WHEN** the member taps the mesversário row
- **THEN** nothing opens

### Requirement: Only the couple's own photos

The photo for a date SHALL come only from the photos of the member's own couple, through
the same short-lived links as the other photos.

#### Scenario: Another couple's photos are never picked
- **GIVEN** two couples who both have photos
- **WHEN** a member of the first couple opens the Home
- **THEN** every photo on the "Today" card belongs to the first couple

#### Scenario: Former member
- **GIVEN** a person who left a couple
- **WHEN** they open the app
- **THEN** no photo of that couple is shown on any celebration row
