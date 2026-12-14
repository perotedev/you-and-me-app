## MODIFIED Requirements

### Requirement: Photo loading placeholders
While a photo is loading, in the moments list, on the moment screen or in the gallery, the app SHALL show a skeleton placeholder with the photo's shape in its place, not a spinner or an empty box, until the image is on screen. The skeleton SHALL pulse gently and SHALL stay still when the device asks for reduced motion. The placeholder SHALL be clearly visible against the screen behind it at every point of its pulse, with the same neutral color on every palette, and on the gallery's dark backdrop. In the gallery, a photo's thumbnail SHALL be shown, once loaded, while the full-size photo loads. When a photo cannot be loaded, its placeholder SHALL stop pulsing.

#### Scenario: Slow connection
- **GIVEN** a moment with three photos and a slow connection
- **WHEN** a member opens the moment
- **THEN** three pulsing placeholders are shown where the thumbnails go, each replaced by its photo when it arrives

#### Scenario: Reduced motion
- **GIVEN** a device set to reduce motion
- **WHEN** photos are loading
- **THEN** the placeholders are shown without pulsing

#### Scenario: Photo that cannot load
- **GIVEN** a photo whose link fails to load
- **WHEN** the moment is shown
- **THEN** its placeholder stays in place, no longer pulsing, and still plainly visible

#### Scenario: Visible on every palette
- **GIVEN** a member using the blue, pink or neutral palette on a slow connection
- **WHEN** photos are loading on the moment screen
- **THEN** the placeholders are plainly visible grey shapes, the same grey on every palette, never fading into the background during the pulse

#### Scenario: Visible in the gallery
- **GIVEN** a member opening a photo in the gallery on a slow connection
- **WHEN** the photo is loading over the dark backdrop
- **THEN** a plainly visible light placeholder is shown in its place

#### Scenario: Outsider
- **GIVEN** someone who is not a member of the couple
- **WHEN** they try to open one of the couple's moments
- **THEN** they see no placeholders and no photos of that moment
