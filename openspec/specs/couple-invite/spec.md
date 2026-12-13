# couple-invite Specification

## Purpose

Let a member bring their partner into the couple's space with a short code and a link that
work once, for a limited time, delivered by e-mail or through any messaging app, without
letting anyone else join, guess their way in or use the app to send e-mail in bulk.

## Requirements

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

### Requirement: One usable invite per couple
A couple SHALL have at most one usable invite: creating a new one cancels the previous one. A couple MUST NOT create more than 10 invites in 24 hours.

#### Scenario: New invite replaces the old one
- **GIVEN** a couple with a pending invite
- **WHEN** a member creates another invite
- **THEN** the earlier code no longer works and only the new one does

#### Scenario: Too many invites
- **GIVEN** a couple that created 10 invites in the last 24 hours
- **WHEN** a member creates another
- **THEN** it is refused with a message to try again later

### Requirement: Codes shown once
The code SHALL be shown to the inviter only when the invite is created. Afterwards the app shows only that an invite is pending, until when, and to which e-mail address if one was given; nobody can read the code back.

#### Scenario: Codes are not readable later
- **GIVEN** a couple with a pending invite
- **WHEN** a member, or anyone else, reads the couple's invites
- **THEN** they see the invite's status, expiry and e-mail address, but never its code

### Requirement: Delivering the invite
The inviter SHALL be able to send the invite by e-mail by typing the partner's address, and to share it through the phone's or browser's share options. The e-mail SHALL come from the app's sender, be written in the inviter's app language (en, pt-BR or es), and contain the code, the link, the inviter's name, the couple name and the expiry. The shared message SHALL contain the same code and link in the inviter's language. An invalid e-mail address MUST be refused before anything is sent.

#### Scenario: Invite by e-mail
- **GIVEN** a member whose app is in Portuguese creating an invite
- **WHEN** they enter "bia@outlook.com" and send it
- **THEN** that address receives an e-mail in Portuguese with the code, the link, the inviter's name, the couple name and the expiry date
- **AND** the app shows that an invite is pending for "bia@outlook.com"

#### Scenario: Invite through the share options
- **GIVEN** a member creating an invite
- **WHEN** they choose to share it
- **THEN** the phone's or browser's share options open with a message containing the code and the link

#### Scenario: Invalid address
- **GIVEN** the invite-by-e-mail form
- **WHEN** the address is not a valid e-mail address
- **THEN** nothing is sent and the form says the address is invalid

#### Scenario: Non-member sends an invite e-mail
- **GIVEN** a signed-in person who is not a member of a couple, or a caller with no session
- **WHEN** they ask the app to send an invite e-mail for that couple
- **THEN** the request is refused and no e-mail is sent

### Requirement: Cancelling an invite
A member SHALL be able to cancel the pending invite. A cancelled invite MUST NOT be accepted, and its e-mail address is no longer kept.

#### Scenario: Member cancels
- **GIVEN** a couple with a pending invite
- **WHEN** a member cancels it
- **THEN** its code no longer works and the app shows no pending invite

#### Scenario: Non-member cancels
- **GIVEN** a signed-in person who is not a member of a couple
- **WHEN** they try to cancel that couple's invite
- **THEN** the request is refused and the invite still works

### Requirement: Accepting an invite
A signed-in person who has a name and belongs to no couple SHALL be able to accept an invite by opening its link or typing its code in the onboarding step, which makes them the couple's second member and opens the couple's home screen. Whoever holds a valid code can accept it, whatever e-mail address the invite was sent to, within the limits of "Invite reserved for the former partner".

#### Scenario: Partner joins with the code
- **GIVEN** Ana's couple with a pending invite "K7QM-3XRP" and Bia signed in with a name and no couple
- **WHEN** Bia types "k7qm3xrp" in the onboarding step
- **THEN** Bia becomes the couple's second member, sees the couple's home, and the invite no longer works

### Requirement: Invite link before sign-in
Opening an invite link while signed out SHALL keep the invite through sign-in and the name step, and then offer to join with it.

#### Scenario: Link opened while signed out
- **GIVEN** Bia is signed out and opens the invite link
- **WHEN** she signs in and completes the name step
- **THEN** the onboarding step offers to join Ana's couple with that invite, without typing the code

### Requirement: Refusing unusable invites
An invite that was used, cancelled or replaced, or that expired, MUST be refused with a message that it is no longer valid. A person who already belongs to a couple, including a member of the inviting couple, MUST NOT accept an invite, and a refused attempt leaves the invite usable when it still is.

#### Scenario: Invite no longer valid
- **GIVEN** an invite that expired, was cancelled, was replaced or was already used
- **WHEN** someone tries to accept it
- **THEN** it is refused with a message that the invite is no longer valid and asks for a new one, and no membership changes

#### Scenario: Person already in a couple
- **GIVEN** a person who already belongs to a couple
- **WHEN** they open an invite link or try to accept a code
- **THEN** it is refused, they are told they already belong to a couple, and the invite still works for someone else

#### Scenario: Inviter accepts their own invite
- **GIVEN** a member of the couple that created the invite
- **WHEN** they try to accept it
- **THEN** it is refused and the invite still works

### Requirement: Guessing protection
The app SHALL slow down code guessing: a person who makes 10 failed accept attempts within an hour MUST have further attempts refused until the hour has passed, even with a correct code, with a message to wait. Invite codes SHALL be stored only in a form from which they cannot be read back.

#### Scenario: Too many wrong codes
- **GIVEN** a person who typed 10 wrong codes in the last hour
- **WHEN** they type an eleventh code, even a valid one
- **THEN** it is refused with a message to try again later, and no membership changes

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
