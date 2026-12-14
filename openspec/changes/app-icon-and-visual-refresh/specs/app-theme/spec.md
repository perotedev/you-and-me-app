## ADDED Requirements

### Requirement: Visual style shared by every palette
Every palette SHALL draw screens the same way, with only the accent and its tints differing: a soft background tinted by the accent, content grouped in white rounded cards, and on Home the days-together counter shown as a highlighted card in the accent color with its number large. Icons SHALL use the accent color when they are actions or the selected tab, and the secondary text color otherwise. Text and icons on the accent, and the accent on white and on the tinted background, MUST keep a contrast ratio of at least 4.5:1 for text and 3:1 for icons.

#### Scenario: Highlighted counter
- **GIVEN** a member whose couple has been together for 1280 days
- **WHEN** they open Home
- **THEN** the number 1280 is shown large in a card in their accent color, with the translated "days together" below it

#### Scenario: Same layout, different accent
- **GIVEN** Ana with the light-pink palette and Cid with the blue palette in the same couple
- **WHEN** each opens Moments
- **THEN** both see the same rounded cards on a soft background, Ana's tinted pink and Cid's tinted blue

#### Scenario: Readable tab bar
- **GIVEN** any palette
- **WHEN** the tab bar is shown
- **THEN** the selected tab's icon and label contrast with the bar by at least 3:1 and 4.5:1

#### Scenario: Signed out
- **GIVEN** a person on the sign-in screen
- **WHEN** the screen is shown
- **THEN** it uses the neutral palette with the same soft background and cards
