# story-search Specification

## Purpose

Lets a couple find moments and milestones on the Story tab by their text, and narrow the results by period, chapter, type and whether they have photos.

## Requirements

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

### Requirement: Text matching

Text SHALL match:
- for a moment: its title, place and description;
- for a milestone: its own title, its note, and the name of its listed kind in the
  searching member's app language.

Matching SHALL ignore case and accents. For a moment, it SHALL also match other forms of
the same word in the moment's language. It SHALL tolerate small typos.

With text, results SHALL be ordered by how well they match, then newest first.

#### Scenario: Accents and case
- **GIVEN** a moment titled "Viagem a São Paulo"
- **WHEN** the member searches "sao paulo"
- **THEN** that moment is found

#### Scenario: Word forms in the moment's language
- **GIVEN** a moment in pt-BR whose description says "fizemos várias viagens"
- **WHEN** the member searches "viagem"
- **THEN** that moment is found

#### Scenario: Typo
- **GIVEN** a moment titled "Casamento da Ana"
- **WHEN** the member searches "casamneto"
- **THEN** that moment is found

#### Scenario: Listed milestone by its translated name
- **GIVEN** a "Wedding" milestone with no custom title, and a member whose app language is pt-BR
- **WHEN** they search "casamento"
- **THEN** that milestone is found

#### Scenario: Place and note
- **GIVEN** a moment whose place is "Lisbon" and a milestone whose note says "at the park"
- **WHEN** the member searches "lisbon", then "park"
- **THEN** the moment is found for "lisbon", and the milestone for "park"

### Requirement: Filters

The member SHALL be able to set the following filters, alone, together, or with text:
- **Period:** a from date, a to date, or both. A moment matches when its date or period
  overlaps the range; a milestone matches when its date is in the range.
- **Chapter:** the entries dated within one of the couple's chapters, from its start up to
  the day before the next chapter starts.
- **Type:** moments only or milestones only.
- **With photos:** only the entries that have at least one stored photo.

With filters only (no text), results SHALL be ordered newest first.

#### Scenario: Period
- **GIVEN** moments on 2023-05-01 and 2024-06-12 and the trip from 2023-12-28 to 2024-01-03
- **WHEN** the member sets the period from 2024-01-01 to 2024-12-31
- **THEN** the 2024-06-12 moment and the trip are listed, newest first, and the 2023-05-01 moment is not

#### Scenario: Chapter
- **GIVEN** the chapter "Dating" from 2022-01-01 and "Engaged" from 2024-03-12
- **WHEN** the member filters by "Dating"
- **THEN** only entries dated from 2022-01-01 to 2024-03-11 are listed

#### Scenario: Type and photos together
- **GIVEN** moments with and without photos, and milestones with photos
- **WHEN** the member chooses "Moments" and "With photos"
- **THEN** only moments that have photos are listed

#### Scenario: Invalid period
- **GIVEN** a member setting a period
- **WHEN** they choose a "to" date before the "from" date
- **THEN** the app says the end cannot be before the start and keeps the previous results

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

### Requirement: Only members search

Search SHALL return only the entries of the member's own couple. A person of another
couple, a former partner who left, and a signed-out person MUST NOT get any of the
couple's moments or milestones from it.

#### Scenario: Another couple
- **GIVEN** a signed-in person of another couple who knows this couple's id
- **WHEN** they search it for "beach"
- **THEN** no entry of this couple is returned

#### Scenario: Former partner
- **GIVEN** a former partner who left the couple
- **WHEN** they search it
- **THEN** nothing is returned

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it calls the search
- **THEN** the call is refused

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
