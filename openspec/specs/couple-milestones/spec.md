# couple-milestones Specification

## Purpose

Let a couple keep the dates that mark their story (first date, first kiss, the proposal,
the wedding, or their own) and see each one inside the chapter it happened in.

## Requirements

### Requirement: Milestone types, names and notes
A milestone SHALL have a type from the list first date, first kiss, first trip, moved in together, proposal, wedding, or custom, a date, and an optional note of up to 280 characters. A milestone of a listed type SHALL be shown with that type's name in the app language unless the couple gave it their own name; a custom milestone MUST have a name. A name SHALL be 1 to 60 characters after trimming. The date MUST NOT be later than today.

#### Scenario: Suggested milestone
- **GIVEN** a member adding a milestone
- **WHEN** they choose "first kiss" on 2021-03-12 with the note "At the bus stop"
- **THEN** the milestone is saved and shown as "first kiss" in each member's app language, with the note

#### Scenario: Custom milestone
- **GIVEN** a member adding a milestone
- **WHEN** they choose custom, named "Adopted Luna", on 2023-08-20
- **THEN** the milestone is saved and shown as "Adopted Luna"

#### Scenario: Invalid milestone
- **GIVEN** a member adding or editing a milestone
- **WHEN** the type is custom without a name, the name is longer than 60 characters, the note is longer than 280 characters, or the date is later than today
- **THEN** nothing is saved and the form says what to fix, in the app language

### Requirement: Each listed type once
A couple SHALL have at most one milestone of each listed type; custom milestones SHALL have no such limit. When a listed type is already used, adding a milestone SHALL NOT offer it again, and a request that would create a second one MUST be refused without changing anything.

#### Scenario: Second first date
- **GIVEN** a couple with a "first date" milestone
- **WHEN** a member adds a milestone
- **THEN** "first date" is not offered
- **AND WHEN** a second "first date" is requested anyway
- **THEN** it is refused and the couple still has one

#### Scenario: Several custom milestones
- **GIVEN** a couple with a custom milestone "Adopted Luna"
- **WHEN** a member adds a custom milestone "Adopted Sol"
- **THEN** both exist

### Requirement: Milestones grouped by chapter
The story SHALL show each milestone inside the chapter whose period contains its date, together with the couple's moments of that chapter, ordered by date, newest first. Milestones dated before the first chapter SHALL be shown in their own group, after every chapter. Moving, adding or deleting a chapter SHALL regroup milestones by their dates without changing the milestones.

#### Scenario: Milestone in its chapter
- **GIVEN** chapters dating (from 2021-03-10) and engaged (from 2024-12-24)
- **WHEN** the couple has "first trip" on 2022-07-02 and "proposal" on 2024-12-24
- **THEN** "first trip" appears in dating and "proposal" in engaged

#### Scenario: Chapter moved
- **GIVEN** the chapters and milestones of the previous scenario
- **WHEN** a member moves "engaged" to start on 2024-12-25
- **THEN** "proposal" now appears in dating, and its date is unchanged

#### Scenario: Before the first chapter
- **GIVEN** a first chapter starting on 2021-03-10
- **WHEN** the couple has "first date" on 2021-02-20
- **THEN** "first date" appears in a group shown after every chapter

#### Scenario: Newest milestone first
- **GIVEN** a dating chapter with "first date" on 2021-03-10 and "first kiss" on 2021-03-12
- **WHEN** a member opens the story
- **THEN** "first kiss" is shown above "first date"

### Requirement: Members manage milestones
Either member of a couple SHALL be able to add, edit and delete its milestones, deletion only after confirming. Milestones SHALL be visible only to the members of their couple and MUST be deleted with the couple's space. Anyone else, including a person from another couple, a former partner who left, and a signed-out caller, MUST NOT read, add, change or delete them.

#### Scenario: Partner edits a milestone
- **GIVEN** a couple with two members and a "first date" milestone on 2021-02-20
- **WHEN** one member changes its date to 2021-02-21
- **THEN** the other member sees the new date the next time the story loads

#### Scenario: Deletion is cancelled
- **GIVEN** a member on the delete confirmation of a milestone
- **WHEN** they cancel
- **THEN** the milestone is unchanged

#### Scenario: Non-member reads or changes milestones
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they request that couple's milestones, or try to add, change or delete one, or to add a milestone to that couple
- **THEN** nothing is returned and nothing changes

#### Scenario: Former partner
- **GIVEN** a person who left a couple
- **WHEN** they request or change that couple's milestones
- **THEN** nothing is returned and nothing changes

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests or changes any milestone
- **THEN** nothing is returned and nothing changes

#### Scenario: Space deleted
- **GIVEN** a couple whose last member leaves
- **WHEN** the space is deleted
- **THEN** its milestones are deleted with it

### Requirement: Milestone photos

A member SHALL be able to add photos to a milestone and delete them, under the rules
moment photos follow:

- Gallery, computer or camera as the source, compression and thumbnail on the device.
- Progress and retry per photo.
- The couple's quota, or the couple's Google Drive.
- Only the date taken kept from EXIF.
- Skeleton placeholders, the full-screen viewer, and deleting after confirming.

Deleting a milestone SHALL delete its photos and free their space, after a confirmation
that says how many photos go with it.

#### Scenario: Adding photos to a milestone
- **GIVEN** the milestone "Proposal" with no photos
- **WHEN** a member adds two photos on its screen
- **THEN** the milestone shows two photos, and the couple's used space grows by their size

#### Scenario: Deleting a milestone with photos
- **GIVEN** the milestone "Proposal" with two photos, using 1 MB
- **WHEN** a member deletes the milestone and confirms the message about its two photos
- **THEN** the milestone and its photos are gone, and the couple uses 1 MB less

#### Scenario: Not enough space
- **GIVEN** a couple storing in Supabase with less space left than the photos need
- **WHEN** a member adds photos to a milestone
- **THEN** nothing is uploaded, and the app says the space is full

#### Scenario: Non-member adds a photo
- **GIVEN** a signed-in person who is not a member of the couple
- **WHEN** they request to upload a photo to the couple's milestone, or to delete one of its photos
- **THEN** the request is refused and nothing changes

### Requirement: Milestone screen

Choosing a milestone on the timeline, in the gallery or in the quick add SHALL open the
milestone's screen. The screen SHALL show:

- the name, date and note;
- the chapter the milestone is in;
- its photos as thumbnails, with "Add photos";
- "Edit", which opens the milestone form, where it can also be deleted;
- "Back".

On the timeline, a milestone with photos SHALL show its first photo as the cover, with
the skeleton while loading, and its photo count. A milestone without photos keeps the
milestone icon.

#### Scenario: Opening from the timeline
- **GIVEN** the milestone "Wedding" with three photos
- **WHEN** a member chooses it on the Story tab
- **THEN** its screen opens with its name, date, chapter and three photos, and "Back" returns to the Story tab

#### Scenario: Cover on the timeline
- **GIVEN** the milestone "Wedding" with three photos, and "First kiss" without photos
- **WHEN** a member opens the Story tab
- **THEN** "Wedding" shows its first photo and "3 photos", and "First kiss" shows the milestone icon

#### Scenario: Editing
- **GIVEN** a member on the "Wedding" screen
- **WHEN** they choose "Edit", change the note and save
- **THEN** the milestone's screen shows the new note

#### Scenario: Outsider opens a milestone
- **GIVEN** a signed-in person who is not a member of the couple
- **WHEN** they open the address of the couple's milestone
- **THEN** none of the milestone or its photos is shown
