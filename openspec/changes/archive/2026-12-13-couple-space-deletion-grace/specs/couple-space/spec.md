## MODIFIED Requirements

### Requirement: Leaving the couple
Either member SHALL be able to leave the couple from Settings after confirming, losing access to it and everything in it at once and returning to onboarding. If the other member stays, the space stays with them and SHALL remember who left (the former partner): from then on it MUST accept only that person back. If the last member leaves, the space SHALL be marked as deleted and become unreachable, and the confirmation MUST say it can be restored for 24 hours and is then deleted forever.

#### Scenario: Partner leaves
- **GIVEN** a couple with Ana and Bia
- **WHEN** Bia leaves after confirming
- **THEN** Bia sees the onboarding step and can no longer read the couple, its members or its invites
- **AND** Ana still has the space, now without a partner, and can invite Bia back but no one else

#### Scenario: Former partner comes back
- **GIVEN** Bia left the couple she shared with Ana
- **WHEN** Ana invites her again and Bia accepts
- **THEN** Bia is a member again and sees the couple's story as it is now

#### Scenario: Last member leaves
- **GIVEN** a couple whose only member is Ana
- **WHEN** Ana leaves after confirming that the space can be restored for 24 hours and is then deleted forever
- **THEN** nobody can read the space or anything in it, its invites cannot be accepted, and Ana sees the onboarding step

#### Scenario: Leaving is cancelled
- **GIVEN** a member on the leave confirmation
- **WHEN** they cancel
- **THEN** nothing changes

#### Scenario: Non-member removes someone
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to make a member of that couple leave
- **THEN** the request is refused and the couple is unchanged

## ADDED Requirements

### Requirement: Restoring a deleted space
For 24 hours after a space is marked as deleted, the person who deleted it SHALL be able to restore it from onboarding, which shows the space's name and until when it can be restored. Restoring MUST bring back the space and everything in it unchanged and make that person its member again. Nobody else MAY restore it, and a person who already belongs to another couple MUST NOT restore it.

#### Scenario: Restored in time
- **GIVEN** Ana deleted "Ana & Bia" 3 hours ago
- **WHEN** she restores it from onboarding
- **THEN** she is a member again and sees its chapters, milestones, moments and photos as before

#### Scenario: Too late
- **GIVEN** Ana deleted a space 25 hours ago
- **WHEN** she opens onboarding
- **THEN** no restore option is shown and the space cannot be restored

#### Scenario: Someone else tries
- **GIVEN** a space deleted by Ana, whose former partner is Bia
- **WHEN** Bia or a person from another couple tries to restore it
- **THEN** the request is refused

#### Scenario: Already in another couple
- **GIVEN** Ana deleted a space and then created a new one
- **WHEN** she tries to restore the deleted space
- **THEN** the request is refused and both spaces stay as they are

### Requirement: Permanent deletion
A space marked as deleted for more than 24 hours SHALL be deleted permanently within the following hour: all its rows in the database and all its files in storage. After that nothing of it MUST remain or be recoverable through the app. A space that still has a member MUST NOT be deleted this way.

#### Scenario: Purged after 24 hours
- **GIVEN** a space with chapters, moments and photos, deleted 24 hours and 30 minutes ago
- **WHEN** the hourly deletion runs
- **THEN** its rows and its photo files no longer exist

#### Scenario: Space with a member is kept
- **GIVEN** a space whose partner left 3 days ago and whose other member stays
- **WHEN** the hourly deletion runs
- **THEN** the space and everything in it are unchanged
