## MODIFIED Requirements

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
