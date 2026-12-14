# Spec Delta

## MODIFIED Requirements

### Requirement: Storage quota
Each couple SHALL have a quota for files kept in Supabase Storage, set by one constant whose current value is 50 MB. The server MUST refuse an upload that would take the couple over the quota, counting photos and thumbnails stored in Supabase Storage and only the thumbnails of photos stored in Google Drive, and the app SHALL say that the space is full in the app language. The Gallery tab SHALL show the space used and the quota while the couple stores photos in Supabase Storage, and SHALL show that photos are kept in the connected Google Drive otherwise.

#### Scenario: Space shown
- **GIVEN** a couple using 12 MB
- **WHEN** a member opens the Gallery tab
- **THEN** they see that 12 MB of 50 MB are used

#### Scenario: Quota full
- **GIVEN** a couple using 49.8 MB
- **WHEN** a member tries to add a 400 KB photo
- **THEN** the photo is not stored and the app says the space is full

#### Scenario: Drive photos count only their thumbnail
- **GIVEN** a couple storing photos in Ana's Drive and using 12 MB of Supabase Storage
- **WHEN** a member adds a 1.5 MB photo with a 30 KB thumbnail
- **THEN** the couple uses about 12.03 MB of Supabase Storage

#### Scenario: Storage shown in Drive mode
- **GIVEN** a couple whose storage is Ana's Google Drive
- **WHEN** a member opens the Gallery tab
- **THEN** they see that photos are kept in Ana's Google Drive

#### Scenario: Another couple's usage
- **GIVEN** Cid, a member of another couple
- **WHEN** he opens his Gallery tab
- **THEN** he sees only his own couple's space used, never Ana's couple's
