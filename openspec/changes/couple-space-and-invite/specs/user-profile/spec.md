# user-profile

## MODIFIED Requirements

### Requirement: Profile privacy
A profile SHALL be editable only by its owner. It SHALL be readable by its owner and by the other member of the owner's couple while both belong to it. Anyone else, including a person with no relationship to the owner, a former partner who left the couple, and a signed-out caller, MUST NOT read or change it. Profiles MUST NOT be created or deleted directly by any client.

#### Scenario: Owner reads their profile
- **GIVEN** a signed-in person
- **WHEN** they request their own profile
- **THEN** they get it

#### Scenario: Partner reads the profile
- **GIVEN** Ana and Bia, members of the same couple
- **WHEN** Bia requests Ana's profile
- **THEN** she gets Ana's name, photo and language

#### Scenario: Partner tries to change the profile
- **GIVEN** Ana and Bia, members of the same couple
- **WHEN** Bia tries to change Ana's name or photo
- **THEN** the request is refused and Ana's profile is unchanged

#### Scenario: Another account reads the profile
- **GIVEN** two accounts that are not in the same couple
- **WHEN** one of them requests or updates the other's profile
- **THEN** nothing is returned and nothing changes

#### Scenario: Former partner reads the profile
- **GIVEN** Bia left the couple she shared with Ana
- **WHEN** Bia requests Ana's profile
- **THEN** nothing is returned

#### Scenario: Signed-out caller
- **GIVEN** a caller with no session
- **WHEN** it requests any profile
- **THEN** nothing is returned

#### Scenario: Client tries to create or delete a profile
- **GIVEN** a signed-in person
- **WHEN** they try to insert a second profile or delete their own
- **THEN** the request is refused
