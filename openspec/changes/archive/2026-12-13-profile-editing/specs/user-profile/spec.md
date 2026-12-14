## ADDED Requirements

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
A person SHALL be able to choose one image from the device's gallery or the computer, or take one with the phone's camera, as their profile photo. The app SHALL crop it to a square, resize it to 512 by 512 pixels and save it as JPEG without EXIF or location on the device before uploading it. A chosen photo SHALL replace the previous one, including a Google picture, and the replaced file SHALL be deleted. "Remove photo" SHALL ask for confirmation and then leave the person with no photo, Google picture included.

#### Scenario: Choosing a photo
- **GIVEN** Ana with her Google picture
- **WHEN** she chooses a photo from her gallery in Settings
- **THEN** her profile shows the new photo, square, and the Google picture is no longer shown

#### Scenario: Taking a profile photo
- **GIVEN** Ana on her phone in Settings
- **WHEN** she chooses "Change photo", then "Take photo", and takes a picture
- **THEN** after the square crop, it becomes her profile photo

#### Scenario: Removing the photo
- **GIVEN** Ana with a profile photo
- **WHEN** she chooses "Remove photo" and confirms
- **THEN** her initial is shown instead, and the photo file is deleted

#### Scenario: Failed upload
- **GIVEN** Ana choosing a new photo with no connection
- **WHEN** the upload fails
- **THEN** the app says the photo could not be saved and her previous photo stays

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
