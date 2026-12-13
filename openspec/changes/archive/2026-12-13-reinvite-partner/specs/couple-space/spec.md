## MODIFIED Requirements

### Requirement: Leaving the couple
Either member SHALL be able to leave the couple from Settings after confirming, losing access to it and everything in it at once and returning to onboarding. If the other member stays, the space stays with them and SHALL remember who left (the former partner): from then on it MUST accept only that person back. If the person leaving is the last member, the space and everything in it SHALL be deleted, and the confirmation MUST say that this cannot be undone.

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
- **WHEN** Ana leaves after confirming that the space will be deleted and this cannot be undone
- **THEN** the space and its invites no longer exist and Ana sees the onboarding step

#### Scenario: Leaving is cancelled
- **GIVEN** a member on the leave confirmation
- **WHEN** they cancel
- **THEN** nothing changes

#### Scenario: Non-member removes someone
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to make a member of that couple leave
- **THEN** the request is refused and the couple is unchanged
