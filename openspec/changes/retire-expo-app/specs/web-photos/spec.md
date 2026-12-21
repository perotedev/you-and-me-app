## REMOVED Requirements

### Requirement: Adding photos to an entry
**Reason**: Adding photos is part of `moment-photos`.
**Migration**: Moved to "Adding photos to an entry" in `moment-photos`, which replaces the Expo "Adding photos".

### Requirement: Photos prepared in the browser
**Reason**: Duplicated "Photo metadata" in `moment-photos`.
**Migration**: `moment-photos` "Photo metadata" now has the sizes, the JPEG quality and the no-location rule; `suggested-moments` keeps "The location stays on the device".

### Requirement: Storage destination and quota
**Reason**: Duplicated `couple-storage` "Couple storage destination", `moment-photos` "Private photo storage" and "Storage quota".
**Migration**: `moment-photos` "Storage quota" now refuses a set of photos before any is sent.

### Requirement: Quick add from the Home and the Gallery
**Reason**: Duplicated `quick-add-photos`.
**Migration**: `quick-add-photos` "Photos first from Home or the Gallery" now opens the file chooser directly; the empty Photos tab is in `couple-gallery` "Gallery tab".

### Requirement: Suggested moments in the quick add
**Reason**: Duplicated `suggested-moments`.
**Migration**: See `suggested-moments`.

### Requirement: Deleting a photo
**Reason**: Duplicated `photo-gallery` "Deleting from the gallery" and `couple-gallery` "Opening a photo and where it belongs".
**Migration**: See those requirements.

### Requirement: Profile photo in Settings
**Reason**: Duplicated `user-profile` "Profile photo".
**Migration**: `user-profile` "Profile photo" now has the crop step.

### Requirement: Only members add or delete photos
**Reason**: Duplicated `moment-photos` "Private photo storage", `quick-add-photos` "Only members use the quick add" and `user-profile` "Profile photo privacy".
**Migration**: See those requirements, and the "Another couple's entry" scenario of `moment-photos` "Adding photos to an entry".
