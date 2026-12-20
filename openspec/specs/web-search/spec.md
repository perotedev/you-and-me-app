# web-search Specification

## Purpose

Lets a couple find moments and milestones on the web Story tab by their text, and narrow the results by period, chapter, type and whether they have photos, following the story-search rules.

## Requirements

### Requirement: Search on the web Story tab

The web Story tab SHALL show a search field and a "Filters" button above the timeline,
below the title. While the field has text or a filter is set, the timeline SHALL be
replaced by the results, and each active filter SHALL be shown as a chip that removes it.
Clearing the text and the filters SHALL bring the timeline back. The search SHALL run
shortly after the member stops typing, without a search button, and SHALL follow the text
matching, filter and ordering rules of `story-search`. While a newer search runs, the
previous results SHALL stay on screen.

#### Scenario: Typing a search
- **GIVEN** a member on the web Story tab with the moments "Beach week" and "Dinner at Lume"
- **WHEN** they type "beach"
- **THEN** the timeline is replaced by a list with "Beach week" only

#### Scenario: Accents and typos
- **GIVEN** a moment titled "Casamento em São Paulo"
- **WHEN** the member types "casamneto sao paulo"
- **THEN** that moment is listed

#### Scenario: Removing a filter chip
- **GIVEN** results filtered by the chapter "Dating" and "With photos"
- **WHEN** the member removes the "With photos" chip
- **THEN** the results are those of "Dating" with or without photos, and only the "Dating" chip remains

#### Scenario: Clearing
- **GIVEN** a member looking at search results
- **WHEN** they clear the text and every filter
- **THEN** the full timeline is shown again

#### Scenario: Nothing found
- **GIVEN** a member who types a text that matches nothing
- **WHEN** the search runs
- **THEN** the page says nothing was found and offers to clear the search

#### Scenario: Search fails
- **GIVEN** a member typing a search while the connection is down
- **WHEN** the search runs
- **THEN** the page says the search could not be done, and the text stays in the field

### Requirement: Filters panel

The "Filters" button SHALL show how many filters are set and open a panel with: a period
(from date, to date, or both), a chapter (any chapter or one of the couple's chapters,
newest first), a type (all, moments, milestones) and a "With photos" switch. Applying
SHALL close the panel and search; "Clear filters" SHALL remove every filter; closing the
panel (its close button, a click outside or Esc) SHALL keep the filters as they were. A
"to" date before the "from" date SHALL be refused with a message, and the panel SHALL stay
open.

#### Scenario: Period and type together
- **GIVEN** moments on 2023-05-01 and 2024-06-12 and a milestone on 2024-03-01
- **WHEN** the member sets the period from 2024-01-01 to 2024-12-31 and the type "Moments", and applies
- **THEN** only the 2024-06-12 moment is listed, and the button shows 2 filters

#### Scenario: Invalid period
- **GIVEN** a member in the filters panel
- **WHEN** they choose a "to" date before the "from" date and apply
- **THEN** the panel says the end cannot be before the start, stays open, and the previous results stay

#### Scenario: Closing without applying
- **GIVEN** a member who changed the type in the filters panel
- **WHEN** they press Esc
- **THEN** the panel closes and the filters are as before

### Requirement: Web search results

Each result SHALL look like the timeline row of that entry: cover or icon, name, date or
period, and photo count. Choosing a result SHALL open that moment or milestone, and going
back, with the app's back button or the browser's, SHALL return to the Story tab with the
same text, filters and results. The search text and filters MUST NOT be put in the page
address. At most 100 results SHALL be listed; when there are more, the page SHALL say so
and suggest narrowing the search.

#### Scenario: Opening and coming back
- **GIVEN** web search results for "beach"
- **WHEN** the member opens "Beach week" and goes back with the browser
- **THEN** the Story tab shows "beach" in the field and the same results

#### Scenario: Address stays clean
- **GIVEN** a member who searched "beach" with the chapter "Dating"
- **WHEN** they look at the page address
- **THEN** it is the Story tab's address, without the text or the filters

#### Scenario: Too many results
- **GIVEN** a couple with 150 moments in 2024
- **WHEN** the member filters by the period 2024
- **THEN** 100 results are listed and the page suggests narrowing the search

### Requirement: Only members search on the web

The web search SHALL return only the entries of the signed-in member's own couple, through
`search_story` running as that member. A person of another couple, a former partner who
left and a signed-out person MUST NOT get any of the couple's moments or milestones from
it.

#### Scenario: Another couple
- **GIVEN** a signed-in person of another couple who knows this couple's id
- **WHEN** they call the search for it with "beach"
- **THEN** no entry of this couple is returned

#### Scenario: Former partner
- **GIVEN** a former partner who left the couple
- **WHEN** they search it from the web
- **THEN** nothing is returned

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it calls the search
- **THEN** the call is refused and no entry is returned
