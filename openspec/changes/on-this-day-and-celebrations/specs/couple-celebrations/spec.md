# Spec Delta

## Purpose

Brings the couple's important dates back on the day they matter: anniversaries, the
monthly mesversário, round day counts, "on this day" entries and the general couple's day,
shown on the Home card and on a Celebrations screen.

## ADDED Requirements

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
their dates in the member's language. Tapping a moment or milestone entry SHALL open it; a
chapter anniversary SHALL open the Story tab. A link SHALL open the Celebrations screen.

#### Scenario: Nothing today
- **GIVEN** a couple with dates but none today
- **WHEN** a member opens the Home
- **THEN** the card says there is nothing to celebrate today and shows the next three dates

#### Scenario: Empty space
- **GIVEN** a couple with no chapters, milestones or moments
- **WHEN** a member opens the Home
- **THEN** no Today card is shown

#### Scenario: Photos loading
- **GIVEN** an "on this day" entry with a cover photo
- **WHEN** the photo is still loading
- **THEN** a skeleton is shown in its place

### Requirement: Celebrations screen

The Celebrations screen SHALL list every celebration from today through the next twelve
months, grouped by month and ordered by date, and today's "on this day" entries at the top.
"On this day" entries of later dates SHALL NOT be listed ahead of time.

#### Scenario: Next twelve months
- **GIVEN** a couple with a wedding on 14 February and a dating chapter started on the 10th
- **WHEN** a member opens the Celebrations screen on 1 January
- **THEN** it shows each mesversário on the 10th, the wedding anniversary in February, and
  the couple's day of their country, grouped by month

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
