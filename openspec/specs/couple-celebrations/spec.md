# couple-celebrations Specification

## Purpose

Brings the couple's important dates back on the day they matter: anniversaries, the
monthly mesversário, round day counts, "on this day" entries and the general couple's day,
shown on the Home card and on a Celebrations screen.

## Requirements

### Requirement: Anniversaries

On the day and month of each milestone and of the start of each chapter, in any later year,
the app SHALL show an anniversary with its name and the number of years. A date of
29 February SHALL be celebrated on 28 February in years that are not leap years.

#### Scenario: Wedding anniversary
- **GIVEN** a couple with the milestone "Wedding" on 14 February 2018
- **WHEN** a member opens the app on 14 February 2026
- **THEN** the Home card shows "Wedding" with 8 years

#### Scenario: Chapter start
- **GIVEN** a couple whose chapter "Engaged" started on 12 March 2024
- **WHEN** a member opens the app on 12 March 2026
- **THEN** the Home card shows the anniversary of "Engaged" with 2 years

#### Scenario: Same day it happened
- **GIVEN** a milestone added with today's date
- **WHEN** the member opens the Home
- **THEN** no anniversary is shown for it, because no year has passed

#### Scenario: Leap day
- **GIVEN** a milestone on 29 February 2024
- **WHEN** a member opens the app on 28 February 2025
- **THEN** the anniversary of that milestone is shown with 1 year

### Requirement: Mesversário

On the same day of each month as the start of the couple's dating chapter, the app SHALL
show the mesversário with the number of months, except on the yearly anniversary itself. A
start day the month does not have SHALL fall on that month's last day. Without a dating
chapter there is no mesversário.

#### Scenario: Monthly date
- **GIVEN** a couple whose dating chapter started on 10 January 2024
- **WHEN** a member opens the app on 10 March 2025
- **THEN** the Home card shows the mesversário with 14 months

#### Scenario: Short month
- **GIVEN** a dating chapter that started on 31 January 2025
- **WHEN** a member opens the app on 28 February 2025
- **THEN** the mesversário with 1 month is shown

#### Scenario: Yearly date wins
- **GIVEN** a dating chapter that started on 10 January 2024
- **WHEN** a member opens the app on 10 January 2025
- **THEN** the anniversary of the chapter is shown and the mesversário is not

### Requirement: Mesversário setting

Each member SHALL be able to turn the mesversário on or off for themselves in Settings. It
SHALL be on by default. Turning it off SHALL hide it in the app and leave it out of their
reminders, without changing what the partner sees.

#### Scenario: Turning it off
- **GIVEN** a member who turns the mesversário off
- **WHEN** they open the app on a mesversário
- **THEN** it is not shown to them, and their partner, who left it on, still sees it

### Requirement: Round day counts

The app SHALL celebrate the days the couple has been together, counted from the start of
their earliest chapter: every 100 days up to 1,000 days, then every 1,000 days.

#### Scenario: Hundred days
- **GIVEN** a couple whose earliest chapter started 100 days ago
- **WHEN** a member opens the Home
- **THEN** the card shows "100 days together"

#### Scenario: Not a round count
- **GIVEN** a couple together for 1,100 days
- **WHEN** a member opens the Home
- **THEN** no day count is shown

### Requirement: On this day

The app SHALL show the moments that happened on today's day and month in earlier years,
with how many years ago and their cover photo. A moment that spans several days SHALL
count on its start date. A milestone of that day SHALL appear once, as its anniversary.

#### Scenario: A moment from last year
- **GIVEN** a moment "Beach week" that started on 1 April 2025 and has photos
- **WHEN** a member opens the app on 1 April 2026
- **THEN** the Home card shows "Beach week", 1 year ago, with its cover photo

#### Scenario: Opening it
- **GIVEN** an "on this day" entry on the Home card
- **WHEN** the member taps it
- **THEN** the moment opens

### Requirement: General couple's day

The app SHALL celebrate the couple's day of the member's country: 12 June in Brazil and
14 February elsewhere for now. The country SHALL come from the device's region. Without a
region it SHALL follow the app language: pt-BR means Brazil; other languages use
14 February.

#### Scenario: Brazil
- **GIVEN** a member whose device region is Brazil
- **WHEN** they open the app on 12 June
- **THEN** the Home card shows the Dia dos Namorados

#### Scenario: Two countries in one couple
- **GIVEN** a couple where one member's device is in Brazil and the other's is in Spain
- **WHEN** each opens the app on 14 February
- **THEN** only the member in Spain sees the couple's day

### Requirement: Home Today card

The Home SHALL show a "Today" card when the couple's space has chapters, milestones or
moments. The card SHALL list today's celebrations and the next three upcoming dates, with
their dates in the member's language and, for the upcoming dates, how many days are left.
Tapping a moment or milestone entry SHALL open it; a chapter anniversary SHALL open the
Story tab. A link SHALL open the Celebrations screen.

#### Scenario: Nothing today
- **GIVEN** a couple with dates but none today
- **WHEN** a member opens the Home
- **THEN** the card says there is nothing to celebrate today and shows the next three dates

#### Scenario: Days left
- **GIVEN** a couple whose next date is their mesversário in 5 days
- **WHEN** a member opens the Home
- **THEN** the card lists the mesversário with its date and "in 5 days"

#### Scenario: Empty space
- **GIVEN** a couple with no chapters, milestones or moments
- **WHEN** a member opens the Home
- **THEN** no Today card is shown

#### Scenario: Photos loading
- **GIVEN** an "on this day" entry with a cover photo
- **WHEN** the photo is still loading
- **THEN** a skeleton is shown in its place

### Requirement: Celebrations screen

The Celebrations page SHALL list every celebration from today through the next twelve
months, grouped by month and ordered by date, and today's "on this day" entries at the top.
"On this day" entries of later dates SHALL NOT be listed ahead of time. It SHALL open from
the Today card's "See all" and from a celebration notification, and "Back" SHALL return to
where the member came from, or to the Home when it was opened directly. Its rows SHALL
open as the Today card's rows do, and a photo SHALL show a skeleton while it loads.

#### Scenario: Next twelve months
- **GIVEN** a couple with a wedding on 14 February and a dating chapter started on the 10th
- **WHEN** a member opens the Celebrations page on 1 January
- **THEN** it shows each mesversário on the 10th, the wedding anniversary in February, and
  the couple's day of their country, grouped by month

#### Scenario: See all
- **GIVEN** a member on the Home with the Today card
- **WHEN** they choose "See all" and then "Back"
- **THEN** the Celebrations page opens, and "Back" returns to the Home

#### Scenario: From a notification
- **GIVEN** a celebration notification on the member's device
- **WHEN** they tap it
- **THEN** the app opens on the Celebrations page, and "Back" leads to the Home

#### Scenario: Signed out
- **GIVEN** a signed-out visitor
- **WHEN** they open the Celebrations page's address
- **THEN** they are sent to sign-in and see no celebrations

### Requirement: Only the couple's own dates

Celebrations SHALL be built only from the member's own couple's chapters, milestones and
moments. A person who is not a member of the couple, or who left it, SHALL NOT see its
celebrations. A signed-out visitor SHALL NOT reach the Home or the Celebrations screen.

#### Scenario: Another couple
- **GIVEN** two couples with dates on the same day
- **WHEN** a member of the first couple opens the Home
- **THEN** only their own couple's celebrations are shown

#### Scenario: Former partner
- **GIVEN** a person who left the couple
- **WHEN** they open the app on the couple's wedding anniversary
- **THEN** that anniversary is not shown to them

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
Photos tab when the row shows a photo. A chapter anniversary SHALL keep opening the Story
tab, and a moment or milestone SHALL keep opening that entry. A row that shows only the
icon SHALL not open anything.

#### Scenario: Open the gallery from the mesversário
- **GIVEN** the mesversário row shows a photo
- **WHEN** the member taps it
- **THEN** the Photos tab opens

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
