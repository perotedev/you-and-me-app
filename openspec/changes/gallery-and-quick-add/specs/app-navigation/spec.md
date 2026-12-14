# Spec Delta

## MODIFIED Requirements

### Requirement: Tab bar for members
A signed-in member of a couple SHALL see a tab bar at the bottom of the app's main screens with four tabs, each with an icon and a translated label: Home, Gallery, Story and Settings. The current tab SHALL be marked with the accent color and announced as selected to screen readers. Choosing a tab SHALL open its screen at its top level. Screens opened from a tab (a moment, a milestone, a chapter, the new-moment form, the quick add) SHALL show over it without the tab bar and offer "Back". A signed-out person, a person on the first-access step and a person without a couple MUST NOT see the tab bar.

#### Scenario: Moving between tabs
- **GIVEN** Ana, a member of a couple, on Home
- **WHEN** she chooses the Gallery tab
- **THEN** the gallery opens and the Gallery tab is marked as selected

#### Scenario: Back to the tab's list
- **GIVEN** Ana viewing a moment she opened from the "Moments" view of the Gallery tab
- **WHEN** she chooses "Back"
- **THEN** the Gallery tab opens on its "Moments" view with the tab bar visible

#### Scenario: Screen reader
- **GIVEN** a member using a screen reader on Home
- **WHEN** they move through the tab bar
- **THEN** each tab is read with its translated name, and Home is read as selected

#### Scenario: Not a member
- **GIVEN** Cid, who is signed in but belongs to no couple, or a signed-out person
- **WHEN** they open the app
- **THEN** no tab bar is shown, and Cid sees the onboarding step with its "Settings" link

#### Scenario: Opening another couple's screen
- **GIVEN** Cid, who is not a member of Ana's couple, opens a link to one of her moments
- **WHEN** the app loads
- **THEN** he sees no tab bar and none of the couple's content, as today

### Requirement: New moment button
Home and the Gallery tab SHALL show a floating round "+" button above the tab bar, in the accent color, with the translated accessible label "Add photos". Choosing it SHALL start the quick add: the photo source first, then the choice of where the photos go. It MUST NOT cover the last item of a list: the list SHALL leave room for it. A moment without photos SHALL still be possible from a chapter's "Add moment" on the Story tab.

#### Scenario: Starting a moment from Home
- **GIVEN** a member on Home
- **WHEN** they choose the "+" button
- **THEN** the app asks for the photo source

#### Scenario: Starting from the Gallery
- **GIVEN** a member on the Gallery tab, on either view
- **WHEN** they choose the "+" button
- **THEN** the app asks for the photo source

#### Scenario: End of a long list
- **GIVEN** a couple with more photos or moments than fit on the screen
- **WHEN** a member scrolls to the end of the Gallery's photos or moments
- **THEN** the last item is fully visible above the "+" button
