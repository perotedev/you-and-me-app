## REMOVED Requirements

### Requirement: Installable web preview
**Reason**: The web app is no longer a preview; installing it is part of the app.
**Migration**: Moved to "Installable app" in `app-branding`. The language rules stay in `app-localization`.

### Requirement: Sign-in with the app's accounts
**Reason**: There is one app and one sign-in. The "finish in the app" message for people without a couple no longer applies, since onboarding is in the web app.
**Migration**: See `user-auth` "Sign-in with an e-mail link", "Sign-in with Google" and "Session and sign-out", and `couple-space` "Onboarding into a couple".

### Requirement: Together hero on the Home
**Reason**: The Home belongs to the couple's space.
**Migration**: Moved to "Together hero on the Home" in `couple-space`, which replaces "Partner and home summary".

### Requirement: Couple names and photos on the Home
**Reason**: Part of the Home hero.
**Migration**: Merged into "Together hero on the Home" in `couple-space`.

### Requirement: Read-only Story
**Reason**: The Story is editable in the web app since web-story-editing.
**Migration**: See `couple-timeline`, `couple-chapters`, `couple-milestones` and `couple-moments`.

### Requirement: Read-only gallery
**Reason**: Photos can be added and deleted in the web app since web-photos.
**Migration**: See `couple-gallery`, `quick-add-photos` and `photo-gallery`.

### Requirement: Photo viewer
**Reason**: Duplicated `photo-gallery` and `couple-gallery` "Opening a photo and where it belongs".
**Migration**: `photo-gallery` "Moving between photos" and "Sharing a photo" now describe the web viewer; the disconnected Drive notice is in `moment-photos` "Viewing and deleting photos".

### Requirement: Settings
**Reason**: Settings is described by `app-settings`, and each action by its own capability.
**Migration**: See `app-settings` "Settings order", `user-profile` ("Editing the name", "Profile photo", "Profile gender"), `app-localization` "Manual language selection", `app-theme` "Palette changes right away", `celebration-reminders` "Reminder settings", `couple-space` ("Editing the couple", "Leaving the couple"), `couple-storage` "Disconnecting the Drive", `user-auth` ("Session and sign-out", "Deleting the account") and `app-branding` "Installable app".

### Requirement: Only the couple's own data
**Reason**: Duplicated `couple-space` "Member-only access" and `user-auth` "Access by sign-in state".
**Migration**: See those requirements.

### Requirement: Counter start in Settings
**Reason**: The counter start is a setting of the couple's space.
**Migration**: Moved to "Home counter start" in `couple-space`.

### Requirement: Storage in Settings
**Reason**: Storage belongs to `couple-storage`.
**Migration**: Moved to "Storage section in Settings" and "Connecting in a new tab" in `couple-storage`.

### Requirement: Drive space in Settings
**Reason**: Storage belongs to `couple-storage`.
**Migration**: Moved to "Drive space in Settings" in `couple-storage`, next to "Reading the Drive's space".

### Requirement: Celebrations page
**Reason**: Duplicated `couple-celebrations` "Celebrations screen".
**Migration**: `couple-celebrations` "Celebrations screen" now covers "See all", the notification, "Back" and sign-in.
