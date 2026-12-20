# Spec Delta

## MODIFIED Requirements

### Requirement: Disconnecting the Drive
Each member SHALL be able to disconnect their own Drive from Settings after confirming; a member MUST NOT disconnect the partner's. The connection SHALL also end when the person revokes the app's access in their Google account, leaves the couple, or deletes their app account. When it ends, the server MUST delete its Google tokens and revoke them when possible, that member's new photos SHALL go to the next destination (the partner's Drive, else Supabase Storage), and photos kept in that Drive SHALL show their thumbnail but, in place of the full photo, a notice that the photo is kept in a disconnected Google Drive. Their files MUST stay in that person's Drive. The other member's Drive, if any, SHALL stay connected. Reconnecting the same Google account SHALL make those photos available again.

#### Scenario: Disconnecting
- **GIVEN** Ana connected her Drive, Bia has none, and the couple has 20 photos in Ana's Drive
- **WHEN** Ana disconnects it and confirms
- **THEN** new photos of both go to Supabase Storage, the 20 photos show their thumbnails, and opening one says it is kept in a disconnected Google Drive

#### Scenario: Disconnecting with two Drives
- **GIVEN** Ana and Bia both connected their own Drive
- **WHEN** Ana disconnects hers and confirms
- **THEN** Bia's Drive stays connected, and the new photos of both go to Bia's Drive

#### Scenario: Partner cannot disconnect
- **GIVEN** a Drive connected by Ana
- **WHEN** Bia opens the storage section
- **THEN** she sees no option to disconnect Ana's Drive, and a direct request from her disconnects only her own Drive, if any

#### Scenario: Access revoked in Google
- **GIVEN** Ana removed the app's access in her Google account, and Bia has no Drive
- **WHEN** a member next uploads or opens a full photo
- **THEN** the connection is marked disconnected, the upload goes to Supabase Storage and the photo shows the disconnected notice

#### Scenario: Access revoked with the partner's Drive connected
- **GIVEN** Ana and Bia both connected a Drive, and Ana removed the app's access in Google
- **WHEN** Ana next uploads a photo
- **THEN** Ana's connection is marked disconnected and the photo goes to Bia's Drive

#### Scenario: Reconnecting the same account
- **GIVEN** a disconnected Drive that Ana had connected, with 20 photos in it
- **WHEN** Ana connects the same Google account again
- **THEN** the 20 photos open full size again and Ana's new photos go to that Drive

#### Scenario: Connecting a different Drive later
- **GIVEN** a disconnected Drive with photos, and Bia connects her own Drive
- **WHEN** a member opens one of the older photos
- **THEN** it still shows the disconnected notice, and new photos go to Bia's Drive

#### Scenario: The connected person deletes their account
- **GIVEN** Ana connected the Drive and Bia stays in the couple
- **WHEN** Ana deletes her account
- **THEN** Ana's Drive is disconnected, its files stay in Ana's Drive, Bia sees the disconnected notice on those photos, and Bia uploads to her own Drive if connected, else Supabase Storage

#### Scenario: The connected person leaves the couple
- **GIVEN** Ana and Bia each connected their own Drive, and the couple has 10 photos in Bia's Drive
- **WHEN** Bia leaves the couple
- **THEN** Bia's connection is disconnected and its tokens are deleted, Ana's new photos go to Ana's Drive and never to Bia's, the 10 photos show their thumbnails with the disconnected notice, and their files stay in Bia's Drive

#### Scenario: Leaving without a Drive
- **GIVEN** Ana connected her Drive and Bia has none
- **WHEN** Bia leaves the couple
- **THEN** Ana's Drive stays connected and keeps receiving Ana's new photos
