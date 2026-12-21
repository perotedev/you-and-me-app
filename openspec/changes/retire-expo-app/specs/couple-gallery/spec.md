## MODIFIED Requirements

### Requirement: Gallery tab

The Photos tab SHALL open directly on the couple's photos, under the title "Photos", with no
switch between views. Moments and milestones are listed in the Story tab, not here. The
space the photos use is shown in Settings, not on this tab.

#### Scenario: Opening the tab
- **GIVEN** a member of a couple with photos
- **WHEN** they choose the Photos tab
- **THEN** the couple's photos are shown, with no "Photos | Moments" switch

#### Scenario: Storage summary
- **GIVEN** a couple using 12 MB of the app's storage
- **WHEN** a member opens the Photos tab
- **THEN** the tab shows the photos without a storage summary, and Settings shows the 12 MB
  used

#### Scenario: Another couple
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Photos tab
- **THEN** he sees only his own couple's photos

#### Scenario: Tab without photos
- **GIVEN** a couple with no photos
- **WHEN** a member opens the Photos tab
- **THEN** it is titled "Photos", like its tab, and tells them to add the first photos
  with the "+", with no mention of a separate app
