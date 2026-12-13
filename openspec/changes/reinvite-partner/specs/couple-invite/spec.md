## MODIFIED Requirements

### Requirement: Creating an invite
A member of a couple with only one member SHALL be able to create an invite when the couple never had a partner or its partner left: an 8-character code of letters and digits that are not easily confused, shown as two groups of four and accepted in any letter case with or without the separator, plus a link that carries the code. An invite SHALL work once and expire 7 days after it is created.

#### Scenario: Member creates an invite
- **GIVEN** a couple with only its creator
- **WHEN** the creator creates an invite
- **THEN** they see a code such as "K7QM-3XRP", a link that carries it, and the date it expires

#### Scenario: Member invites the partner back
- **GIVEN** a couple whose partner left
- **WHEN** the member who stayed creates an invite
- **THEN** they see the code, the link and the date it expires, and a note that only the partner who left can use it

#### Scenario: Couple already has or had a partner
- **GIVEN** a couple with two members, including one whose former partner came back
- **WHEN** a member tries to create an invite
- **THEN** the request is refused and no invite is created

#### Scenario: Non-member creates an invite
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to create an invite for that couple
- **THEN** the request is refused

### Requirement: Accepting an invite
A signed-in person who has a name and belongs to no couple SHALL be able to accept an invite by opening its link or typing its code in the onboarding step, which makes them the couple's second member and opens the couple's home screen. Whoever holds a valid code can accept it, whatever e-mail address the invite was sent to, within the limits of "Invite reserved for the former partner".

#### Scenario: Partner joins with the code
- **GIVEN** Ana's couple with a pending invite "K7QM-3XRP" and Bia signed in with a name and no couple
- **WHEN** Bia types "k7qm3xrp" in the onboarding step
- **THEN** Bia becomes the couple's second member, sees the couple's home, and the invite no longer works

## ADDED Requirements

### Requirement: Invite reserved for the former partner
An invite of a couple whose partner left MUST be accepted only by that former partner. Anyone else who tries is told that the invite is meant for someone else, does not join, and the invite stays usable. If the former partner's account no longer exists, nobody can join that couple.

#### Scenario: Former partner rejoins
- **GIVEN** Bia left Ana's couple and Ana created a new invite
- **WHEN** Bia accepts it
- **THEN** Bia is the couple's second member again

#### Scenario: Someone else uses the invite
- **GIVEN** Bia left Ana's couple and Ana created a new invite
- **WHEN** Cid, who was never in that couple, tries to accept it
- **THEN** Cid is told the invite is meant for someone else, does not join, and Bia can still use the invite
