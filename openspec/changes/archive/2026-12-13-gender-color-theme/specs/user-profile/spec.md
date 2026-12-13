## ADDED Requirements

### Requirement: Profile gender
A profile SHALL have a gender, one of `male`, `female` or `other`, unset for a new account until the person chooses it at first access. Only the owner MAY set or change it, and any other value MUST be refused. It follows the profile privacy rules and is used only to choose the app colors.

#### Scenario: New account
- **GIVEN** a person signs in for the first time
- **WHEN** the account is created
- **THEN** its profile has no gender

#### Scenario: Owner picks a gender
- **GIVEN** a signed-in person with no gender
- **WHEN** they pick "Female"
- **THEN** their profile gender is `female`

#### Scenario: Owner changes the gender
- **GIVEN** a person whose gender is `male`
- **WHEN** they pick "Other" in Settings
- **THEN** their profile gender is `other`

#### Scenario: Unsupported value
- **GIVEN** a signed-in person
- **WHEN** they try to store the gender `robot`
- **THEN** the request is refused and the gender is unchanged

#### Scenario: Partner tries to change the gender
- **GIVEN** Ana and Bia, members of the same couple
- **WHEN** Bia tries to change Ana's gender
- **THEN** the request is refused and Ana's gender is unchanged

#### Scenario: Someone outside the couple
- **GIVEN** two accounts that are not in the same couple
- **WHEN** one of them reads or updates the other's gender
- **THEN** nothing is returned and nothing changes
