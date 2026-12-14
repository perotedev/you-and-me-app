# Spec Delta

## ADDED Requirements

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
