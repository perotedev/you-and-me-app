# user-profile Specification

## Purpose

Give every account a profile with the person's name, picture and language, private to its
owner until the couple features share it, and make the account language reach the e-mails
the person receives.

## Requirements

### Requirement: Profile created with the account
Every account SHALL have exactly one profile, created when the account is created, with the Google name and picture when the account comes from Google, and a language. Accounts created by e-mail start with an empty name, filled in at the name step.

#### Scenario: Profile from an e-mail link
- **GIVEN** a person signs in by e-mail link for the first time while the app is in Spanish
- **WHEN** the account is created
- **THEN** its profile has an empty name, no picture and the language `es`

#### Scenario: Name from the name step
- **GIVEN** a new e-mail account at the name step
- **WHEN** the person enters "Ana"
- **THEN** its profile has the display name "Ana"

#### Scenario: Profile from Google
- **GIVEN** a person signs in with Google for the first time
- **WHEN** the account is created
- **THEN** its profile has their Google name and picture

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

### Requirement: Account language
The account SHALL keep the person's current app language (en, pt-BR or es). While signed in, changing the language in Settings MUST update the account language, and signing in MUST bring the account language in line with the app. Any other value MUST be stored as English.

#### Scenario: Changing language while signed in
- **GIVEN** a signed-in person whose account language is `pt-BR`
- **WHEN** they pick English in Settings
- **THEN** the account language becomes `en`

#### Scenario: Google account in another language
- **GIVEN** a person whose app is in Portuguese signs in with Google for the first time
- **WHEN** sign-in completes
- **THEN** the account language is `pt-BR`

#### Scenario: Unsupported value
- **GIVEN** an account update that sets the language to `fr`
- **WHEN** it is stored
- **THEN** the account language is `en`

### Requirement: Auth e-mails in the account language
The sign-in e-mails (the first one sent to a new address and later ones) SHALL be written in the account language: Brazilian Portuguese for `pt-BR`, Spanish for `es`, and English otherwise.

#### Scenario: First e-mail in Portuguese
- **GIVEN** a person asks for a sign-in e-mail for a new address while the app is in Portuguese
- **WHEN** the e-mail arrives
- **THEN** its text is in Brazilian Portuguese

#### Scenario: Sign-in e-mail after changing language
- **GIVEN** a person whose account language was changed to Spanish
- **WHEN** they sign out and ask for a sign-in e-mail
- **THEN** the e-mail text is in Spanish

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
