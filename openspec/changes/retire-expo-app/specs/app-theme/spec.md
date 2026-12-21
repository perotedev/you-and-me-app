## MODIFIED Requirements

### Requirement: Visual style shared by every palette
Every palette SHALL draw screens the same way, with only the accent and its tints differing: a soft background tinted by the accent, content grouped in white rounded cards, and on Home the together hero with the time together shown large. Icons SHALL use the accent color when they are actions or the selected tab, and the secondary text color otherwise. Text and icons on the accent, and the accent on white and on the tinted background, MUST keep a contrast ratio of at least 4.5:1 for text and 3:1 for icons.

#### Scenario: Highlighted counter
- **GIVEN** a member whose couple has been together for 3 years, 6 months and 2 days
- **WHEN** they open Home
- **THEN** the years, months and days are shown large in the hero, tinted by their accent,
  with the running clock below

#### Scenario: Same layout, different accent
- **GIVEN** Ana with the light-pink palette and Cid with the blue palette in the same couple
- **WHEN** each opens the Story tab
- **THEN** both see the same rounded cards on a soft background, Ana's tinted pink and Cid's tinted blue

#### Scenario: Readable tab bar
- **GIVEN** any palette
- **WHEN** the tab bar is shown
- **THEN** the selected tab's icon and label contrast with the bar by at least 3:1 and 4.5:1

#### Scenario: Signed out
- **GIVEN** a person on the sign-in screen
- **WHEN** the screen is shown
- **THEN** it uses the neutral palette with the same soft background and cards

## ADDED Requirements

### Requirement: Visible badges
Badges and icon tiles drawn with the palette's soft accent SHALL stand out from the white
cards and from the screen background in every palette, while the accent and the body text
on them stay readable (4.5:1).

#### Scenario: Days left in the blue palette
- **GIVEN** a person whose palette is blue
- **WHEN** the Home shows the Today card with an upcoming date
- **THEN** the date's icon tile and its "in N days" pill are clearly set apart from the card
