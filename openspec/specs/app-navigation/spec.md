# app-navigation Specification

## Purpose

How a member of a couple moves around the app: the tab bar, the floating "+" button for
a new moment, and icon buttons with accessible labels.

## Requirements

### Requirement: Tab bar for members
A signed-in member of a couple SHALL see a tab bar at the bottom of the app's main screens with four tabs, each with an icon and a translated label: Home, Story, Photos and Settings. The current tab SHALL be marked with the accent color and announced as selected to screen readers. Choosing a tab SHALL open its screen at its top level. Screens opened from a tab (a moment, a milestone, a form, the Celebrations page, the quick add) SHALL show without the tab bar and offer "Back". A signed-out person, a person on the first-access step and a person without a couple MUST NOT see the tab bar.

#### Scenario: Moving between tabs
- **GIVEN** Ana, a member of a couple, on Home
- **WHEN** she chooses the Photos tab
- **THEN** the couple's photos open and the Photos tab is marked as selected

#### Scenario: Back to the tab's list
- **GIVEN** Ana viewing a moment she opened from the Story tab
- **WHEN** she chooses "Back"
- **THEN** the Story tab opens with the tab bar visible

#### Scenario: Screen reader
- **GIVEN** a member using a screen reader on Home
- **WHEN** they move through the tab bar
- **THEN** each tab is read with its translated name, and Home is read as selected

#### Scenario: Not a member
- **GIVEN** Cid, who is signed in but belongs to no couple, or a signed-out person
- **WHEN** they open the app
- **THEN** no tab bar is shown, and Cid sees onboarding with the language choice and "Sign out"

#### Scenario: Opening another couple's screen
- **GIVEN** Cid, who is not a member of Ana's couple, opens a link to one of her moments
- **WHEN** the app loads
- **THEN** he sees no tab bar and none of the couple's content

### Requirement: New moment button
Home and the Photos tab SHALL show a floating round "+" button above the tab bar, in the accent color, with the translated accessible label "Add photos". Choosing it SHALL start the quick add: the device's file chooser opens at once, and then the member chooses where the photos go. It MUST NOT cover the last item of a list: the list SHALL leave room for it. A moment without photos SHALL still be possible from a chapter's "Add moment" on the Story tab.

#### Scenario: Starting a moment from Home
- **GIVEN** a member on Home
- **WHEN** they choose the "+" button
- **THEN** the device's file chooser opens for photos

#### Scenario: Starting from the Gallery
- **GIVEN** a member on the Photos tab
- **WHEN** they choose the "+" button
- **THEN** the device's file chooser opens for photos

#### Scenario: End of a long list
- **GIVEN** a couple with more photos than fit on the screen
- **WHEN** a member scrolls to the end of the Photos tab
- **THEN** the last item is fully visible above the "+" button

### Requirement: Icon buttons
Actions with a widely known symbol SHALL be shown as icon buttons: back, close, settings, edit, delete, share, add photo, previous photo and next photo. Every icon button MUST have a translated accessible label and a touch area of at least 44 by 44 points, and on web it SHALL show its label as a tooltip. Other buttons SHALL keep their translated text and MAY show a leading icon. A destructive icon (delete) SHALL still ask for confirmation as today.

#### Scenario: Icon-only back
- **GIVEN** a member viewing a moment
- **WHEN** a screen reader reads the top of the screen
- **THEN** the back icon is read as "Back" in the person's language

#### Scenario: Button with text and icon
- **GIVEN** a member in Settings whose couple has no Drive
- **WHEN** the storage section is shown
- **THEN** "Connect Google Drive" shows its text with a Drive icon before it

#### Scenario: Deleting from an icon
- **GIVEN** a member viewing a photo full size
- **WHEN** they choose the delete icon
- **THEN** the confirmation dialog opens and nothing is deleted until they confirm
