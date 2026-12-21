## MODIFIED Requirements

### Requirement: Search on the Story tab

The Story tab SHALL show a search field and a "Filters" button above the timeline, below
the title. While the field has text or a filter is set, the timeline SHALL be replaced by
the search results, and each active filter SHALL be shown as a chip that removes it.
Clearing the text and the filters SHALL bring the timeline back. The search SHALL run
shortly after the member stops typing, without a search button. While a newer search runs,
the previous results SHALL stay on screen.

#### Scenario: Typing a search
- **GIVEN** a member on the Story tab with the moments "Beach week" and "Dinner at Lume"
- **WHEN** they type "beach"
- **THEN** the timeline is replaced by a list with "Beach week" only

#### Scenario: Clearing
- **GIVEN** a member looking at search results
- **WHEN** they clear the text and every filter
- **THEN** the full timeline is shown again

#### Scenario: Nothing found
- **GIVEN** a member who types a text that matches nothing
- **WHEN** the search runs
- **THEN** the app says nothing was found and offers to clear the search

#### Scenario: Removing a filter chip
- **GIVEN** results filtered by the chapter "Dating" and "With photos"
- **WHEN** the member removes the "With photos" chip
- **THEN** the results are those of "Dating" with or without photos, and only the "Dating"
  chip remains

#### Scenario: Search fails
- **GIVEN** a member typing a search while the connection is down
- **WHEN** the search runs
- **THEN** the app says the search could not be done, and the text stays in the field

### Requirement: Results

Each result SHALL show what the timeline shows for that entry: cover or icon, name, date
or period, and photo count. Choosing a result SHALL open that moment or milestone, and
going back, with the app's "Back" or the browser's, SHALL return to the Story tab with the
same text, filters and results. The search text and filters MUST NOT be put in the page
address. At most 100 results SHALL be listed; when there are more, the app SHALL say so and
suggest narrowing the search.

#### Scenario: Opening and coming back
- **GIVEN** search results for "beach"
- **WHEN** the member opens "Beach week" and goes back with the browser
- **THEN** the Story tab still shows "beach" in the field and the same results

#### Scenario: Too many results
- **GIVEN** a couple with 150 moments in 2024
- **WHEN** the member filters by the period 2024
- **THEN** 100 results are listed and the app suggests narrowing the search

#### Scenario: Address stays clean
- **GIVEN** a member who searched "beach" with the chapter "Dating"
- **WHEN** they look at the page address
- **THEN** it is the Story tab's address, without the text or the filters

## ADDED Requirements

### Requirement: Filters panel

The "Filters" button SHALL show how many filters are set and open a panel with the period,
the chapter (any chapter or one of the couple's chapters, newest first), the type (all,
moments, milestones) and "With photos". Applying SHALL close the panel and search. "Clear
filters" SHALL remove every filter. Closing the panel with its close button, a click
outside or Esc SHALL keep the filters as they were. An invalid period SHALL keep the panel
open.

#### Scenario: Period and type together
- **GIVEN** moments on 2023-05-01 and 2024-06-12 and a milestone on 2024-03-01
- **WHEN** the member sets the period from 2024-01-01 to 2024-12-31 and the type
  "Moments", and applies
- **THEN** only the 2024-06-12 moment is listed, and the button shows 2 filters

#### Scenario: Invalid period in the panel
- **GIVEN** a member in the filters panel
- **WHEN** they choose a "to" date before the "from" date and apply
- **THEN** the panel says the end cannot be before the start, stays open, and the previous
  results stay

#### Scenario: Closing without applying
- **GIVEN** a member who changed the type in the filters panel
- **WHEN** they press Esc
- **THEN** the panel closes and the filters are as before

#### Scenario: Another couple's chapters
- **GIVEN** a member opening the filters panel
- **WHEN** the chapter list is shown
- **THEN** it lists only their own couple's chapters
