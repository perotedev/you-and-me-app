# Proposal

## Why

Each person's name and photo come from their e-mail or Google account, and they are not
always how people want to appear to their partner. Today the name can only be typed once,
at the first-access step, and the photo can only come from Google. The couple also asked
that, once the partner has joined, home shows both of their photos.

Roadmap: a follow-up to the accounts phase (`auth-google-and-email`, `couple-space-and-invite`),
placed after `settings-path-everywhere` and before `couple-space-deletion-grace`.

## What Changes

- Settings gets a "Your profile" section, after the couple and invite sections and before
  the language: the person's photo (or their initial) and name.
  - "Edit name" opens a dialog with the same rules as the first-access step (required,
    at most 80 characters, trimmed).
  - "Change photo" asks, on a phone, "Take photo" or "Choose from gallery"; on the
    computer it opens the file chooser. On the device the image is cropped to a square, resized to 512 × 512 and saved as JPEG without
    EXIF or location, then uploaded. "Remove photo" goes back to the initial, after
    confirming.
- A chosen photo replaces the Google picture. Removing it removes the Google picture as
  well (the person chose not to show one).
- Home shows both photos side by side, with both names, once the partner has joined
  (today it shows only the partner's). Before that, home is unchanged.
- Profile photos show the skeleton placeholder while they load (rule from
  `photo-gallery`), and the initial when there is no photo or it cannot be loaded.
- Photos are private: only the person and their current partner can see them, through
  short-lived links, like moment photos.
- Adding photos to a moment also offers "Take photo" on a phone (added at the user's
  request while planning): the same choice as the profile photo, one picture at a time,
  processed like gallery photos (2048 px JPEG, EXIF and location dropped, date kept).
- The first time the camera is used, the phone asks for permission; if it is refused,
  the app says how to allow it in the phone's settings.
- **Data model:** `profiles.avatar_path` (the photo's place in a new private Storage
  bucket `avatars`). Clients can update it only with a path in their own folder.

Out of scope: editing the e-mail, the camera on the computer, editing the photo (filters, rotation), showing photos elsewhere (story, moments),
and deleting photos when an account is deleted (change `account-deletion`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-profile`: adds "Editing the name", "Profile photo" and "Profile photo privacy".
- `app-settings`: "Settings order" adds the profile section.
- `couple-space`: "Partner and home summary" shows both photos once the partner joined.
- `moment-photos`: "Adding photos" adds taking a photo with the camera.

## Impact

- **Database:** migration adds `profiles.avatar_path`, grants its update, the `avatars`
  bucket and its Storage policies; pgTAP tests. Types regenerated.
- **Code:** shared name and photo rules in `packages/shared`; app `profile/` module
  (profile section, name dialog, photo picking and upload, `Avatar` with skeleton); home
  and Settings screens; translations in en, pt-BR and es.
- **Dependencies:** none new (`expo-image-picker`, `expo-image-manipulator` and
  `expo-image` are already installed). `app.json` gets the `expo-image-picker` plugin
  with the camera permission text (used by development and store builds; Expo Go has its
  own) and no microphone permission.
- **RLS:** new Storage policies on `storage.objects` for `avatars` (read by owner and
  current partner; write and delete by owner only, in their own folder); `profiles`
  policies unchanged.
- **Cost:** about 50–100 KB per person in Supabase Storage, outside the couple's photo
  quota (one photo per person, replaced in place). Loading a photo is one small download.
  No AI calls.
- **Privacy:** photos are re-encoded on the device without EXIF or location, stored in a
  private bucket and shown only to the owner and their current partner; a former partner
  loses access when they leave. The replaced photo is deleted.
