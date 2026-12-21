# app-theme Specification

## Purpose

Give each person the app in their own colors, chosen from their profile gender, while every
palette keeps a shared set of common colors so the app stays recognisable.

## Requirements

### Requirement: Palette from the profile gender
While signed in, the app SHALL show every screen in the palette of the signed-in person's own gender: blue tones for `male`, light-pink tones for `female`, and neutral tones for `other` or no gender. Each person sees their own palette, whatever their partner chose. Signed-out screens SHALL use the neutral palette.

#### Scenario: Male palette
- **GIVEN** a signed-in person whose gender is `male`
- **WHEN** they open any screen
- **THEN** buttons, links and highlights use the blue palette

#### Scenario: Female palette
- **GIVEN** a signed-in person whose gender is `female`
- **WHEN** they open any screen
- **THEN** buttons, links and highlights use the light-pink palette

#### Scenario: Other palette
- **GIVEN** a signed-in person whose gender is `other`
- **WHEN** they open any screen
- **THEN** buttons, links and highlights use the neutral palette

#### Scenario: No gender chosen
- **GIVEN** a signed-in person who has not chosen a gender yet
- **WHEN** the first-access step is shown
- **THEN** it uses the neutral palette

#### Scenario: Partners see their own palettes
- **GIVEN** Ana chose `female` and Cid chose `male` in the same couple
- **WHEN** each opens the home screen
- **THEN** Ana sees the light-pink palette and Cid sees the blue palette

#### Scenario: Signed out
- **GIVEN** a person on the sign-in screen
- **WHEN** the screen is shown
- **THEN** it uses the neutral palette

### Requirement: Colors shared by every palette
Every palette SHALL use the same colors for text, secondary text, borders, errors and white, and only the accent and its tints SHALL differ. Text on an accent color and the accent on white MUST meet a contrast ratio of at least 4.5:1.

#### Scenario: Same error color
- **GIVEN** two people with different palettes
- **WHEN** each sees a form error
- **THEN** the error text has the same color for both

#### Scenario: Readable buttons
- **GIVEN** any palette
- **WHEN** a primary button is shown
- **THEN** its label contrasts with its background by at least 4.5:1

### Requirement: Palette changes right away
Changing the gender SHALL update the palette on every screen without restarting the app or signing in again.

#### Scenario: Switching in Settings
- **GIVEN** a signed-in person with the neutral palette
- **WHEN** they pick "Male" in Settings
- **THEN** Settings and every screen opened afterwards use the blue palette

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

### Requirement: Visible badges
Badges and icon tiles drawn with the palette's soft accent SHALL stand out from the white
cards and from the screen background in every palette, while the accent and the body text
on them stay readable (4.5:1).

#### Scenario: Days left in the blue palette
- **GIVEN** a person whose palette is blue
- **WHEN** the Home shows the Today card with an upcoming date
- **THEN** the date's icon tile and its "in N days" pill are clearly set apart from the card
