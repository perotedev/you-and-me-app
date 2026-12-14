## MODIFIED Requirements

### Requirement: Partner and home summary
The home screen SHALL show the couple name, both members' photos side by side with their names when there is a partner (the initial for a member without a photo), how many days the couple has been together counted from the start date, using the app language's plural rules, and the current chapter with the date it started. It SHALL open the couple's story. Settings SHALL show the couple details and the partner. A member without a partner SHALL see that the partner has not joined yet and how to invite them.

#### Scenario: Couple with a partner
- **GIVEN** a couple "Ana & Bia" that started 100 days ago, with both members
- **WHEN** Ana opens the home screen
- **THEN** she sees "Ana & Bia", her photo and Bia's side by side with their names, and that they have been together for 100 days

#### Scenario: Current chapter on home
- **GIVEN** a couple whose latest chapter is "engaged", started on 2024-12-24
- **WHEN** a member opens the home screen
- **THEN** they see "engaged" in the app language with its start date, and can open the story from there

#### Scenario: No chapters
- **GIVEN** a couple who deleted every chapter
- **WHEN** a member opens the home screen
- **THEN** no current chapter is shown, and the story can still be opened

#### Scenario: Waiting for the partner
- **GIVEN** a couple with only its creator
- **WHEN** the creator opens the home screen
- **THEN** they see that their partner has not joined yet and a way to invite them

#### Scenario: Partner without a photo
- **GIVEN** Ana with a profile photo and Bia without one
- **WHEN** Ana opens the home screen
- **THEN** she sees her photo and Bia's initial side by side

#### Scenario: Outsider
- **GIVEN** Cid, who is not a member of the couple
- **WHEN** he opens the address of the couple's home
- **THEN** he sees his own onboarding, not the couple's names or photos
