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

### Requirement: Editing the name
A person SHALL be able to change their display name in Settings, with the same rules as the first-access step: required after trimming spaces, at most 80 characters. An invalid name MUST NOT be saved, and the dialog SHALL say what to fix in the app language. The partner SHALL see the new name the next time they open home or Settings.

#### Scenario: New name
- **GIVEN** Ana, whose name came from her e-mail as "ana.souza"
- **WHEN** she changes it to "Ana" in Settings and saves
- **THEN** her profile shows "Ana", and Bia sees "Ana" on home

#### Scenario: Blank name
- **GIVEN** a person editing their name
- **WHEN** they clear it and save
- **THEN** nothing is saved and the dialog asks for a name

#### Scenario: Cancel
- **GIVEN** a person who typed a new name in the dialog
- **WHEN** they cancel
- **THEN** their name is unchanged

### Requirement: Profile photo
A person SHALL be able to choose one image through the device's file chooser (gallery, camera or files) as their profile photo in Settings. Before saving, the app SHALL show a crop step: a square frame with a round guide, starting on the centre square, where the person drags the photo and zooms in (slider, wheel, pinch or the arrow keys) and then uses or cancels it. The app SHALL save the chosen square at 512 × 512 px as JPEG, without EXIF or location, on the device before uploading it. A new photo SHALL replace the previous one, including a Google picture, and the replaced file SHALL be deleted. "Remove photo" SHALL ask for confirmation and then leave the person with no photo, Google picture included.

#### Scenario: Choosing a photo
- **GIVEN** Ana with her Google picture
- **WHEN** she chooses a 3000 × 2000 px photo in Settings and uses it without moving it
- **THEN** her profile shows the centre square at 512 × 512 px, and the Google picture is
  no longer shown

#### Scenario: Taking a profile photo
- **GIVEN** Ana on her phone in Settings
- **WHEN** she chooses "Change photo", then the camera in the file chooser, and takes a picture
- **THEN** after the crop step, it becomes her profile photo

#### Scenario: Cropping the photo
- **GIVEN** the crop step open on a 3000 × 2000 px photo
- **WHEN** Ana zooms in, drags the photo to its left edge and uses it
- **THEN** the saved 512 × 512 px photo is the square she framed, and the frame never goes
  past the photo's edges

#### Scenario: Cancelling the crop
- **GIVEN** Ana with a profile photo and the crop step open on a new one
- **WHEN** she cancels or presses Esc
- **THEN** nothing is uploaded and her current photo stays

#### Scenario: Removing the photo
- **GIVEN** Ana with a profile photo
- **WHEN** she chooses "Remove photo" and confirms
- **THEN** her initial is shown instead, and the photo file is deleted

#### Scenario: Failed upload
- **GIVEN** Ana choosing a new photo with no connection
- **WHEN** the upload fails
- **THEN** the app says the photo could not be saved and her previous photo stays

#### Scenario: Partner's photo
- **GIVEN** Ana and Bia in the same couple
- **WHEN** Bia tries to write a file in Ana's profile photo place
- **THEN** the storage refuses it and Ana's photo is unchanged

### Requirement: Showing a profile photo
While a profile photo loads, a placeholder SHALL be shown in its place. A person without a photo, or whose photo cannot be loaded, SHALL be shown with the first letter of their name.

#### Scenario: No photo
- **GIVEN** Bia without a profile photo
- **WHEN** Ana opens home
- **THEN** Bia is shown with the letter "B"

#### Scenario: Slow connection
- **GIVEN** Ana's photo loading on a slow connection
- **WHEN** Bia opens home
- **THEN** a placeholder is shown until the photo arrives

### Requirement: Profile photo privacy
A profile photo SHALL be visible only to its owner and to their current partner, through short-lived links. Only the owner SHALL be able to add, replace or remove it, and only in their own place. A person from another couple, a former partner who left, and a signed-out caller MUST NOT see or change it.

#### Scenario: Partner sees the photo
- **GIVEN** Ana and Bia in the same couple, Ana with a profile photo
- **WHEN** Bia opens home
- **THEN** she sees Ana's photo

#### Scenario: Partner tries to replace the photo
- **GIVEN** Ana and Bia in the same couple
- **WHEN** Bia tries to upload a file to Ana's place or set Ana's photo
- **THEN** the request is refused and Ana's photo is unchanged

#### Scenario: Outsider
- **GIVEN** Cid, who is not in Ana's couple
- **WHEN** he asks for a link to Ana's photo
- **THEN** no link is given

#### Scenario: Former partner
- **GIVEN** Bia left the couple she shared with Ana
- **WHEN** Bia asks for a link to Ana's photo
- **THEN** no link is given
