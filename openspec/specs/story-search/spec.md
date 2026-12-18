# story-search Specification

## Purpose

Lets a couple find moments and milestones on the Story tab by their text, and narrow the results by period, chapter, type and whether they have photos.

## Requirements

### Requirement: Search on the Story tab

The Story tab SHALL show a search field and a filters button above the timeline. While the
field has text or a filter is set, the timeline SHALL be replaced by the search results
and the active filters SHALL be shown. Clearing the text and the filters SHALL bring the
timeline back. The search SHALL run shortly after the member stops typing, without a
search button.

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
going back SHALL return to the same search. At most 100 results SHALL be listed; when
there are more, the app SHALL say so and suggest narrowing the search.

#### Scenario: Opening and coming back
- **GIVEN** search results for "beach"
- **WHEN** the member opens "Beach week" and goes back
- **THEN** the Story tab still shows the results for "beach"

#### Scenario: Too many results
- **GIVEN** a couple with 150 moments in 2024
- **WHEN** the member filters by the period 2024
- **THEN** 100 results are listed and the app suggests narrowing the search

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
