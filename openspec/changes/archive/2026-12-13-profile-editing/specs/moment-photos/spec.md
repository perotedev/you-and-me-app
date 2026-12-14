## MODIFIED Requirements

### Requirement: Adding photos
A member SHALL be able to add one or more photos to a moment while creating it or later, from the device's gallery or the computer, or take one with the phone's camera. Each photo SHALL be compressed on the device to at most 2048 pixels on its long side as JPEG, with a thumbnail made on the device. The upload SHALL show progress per photo and let a failed photo be retried without re-sending the others. A photo SHALL be kept only if its stored files have the declared sizes and are JPEG images.

#### Scenario: Several photos
- **GIVEN** a member creating a moment
- **WHEN** they pick three photos and save
- **THEN** the moment has three photos, each shown with its thumbnail

#### Scenario: Failed photo
- **GIVEN** three photos uploading and the connection drops during the third
- **WHEN** the connection returns and the member retries
- **THEN** only the third photo is sent again and the moment ends with three photos

#### Scenario: Stored file is not a photo
- **GIVEN** an upload whose stored file has the declared size but is not a JPEG image
- **WHEN** the upload is completed
- **THEN** the photo is reported as failed, its files are removed and it is not added to the moment

#### Scenario: Taking a photo
- **GIVEN** a member adding photos to a moment on a phone
- **WHEN** they choose "Take photo", allow the camera and take a picture
- **THEN** the photo is added to the moment like one from the gallery, with the date it was taken and without its location

#### Scenario: Camera not allowed
- **GIVEN** a member who has not allowed the app to use the camera
- **WHEN** they choose "Take photo" and refuse
- **THEN** no photo is added and the app says how to allow the camera in the phone's settings
