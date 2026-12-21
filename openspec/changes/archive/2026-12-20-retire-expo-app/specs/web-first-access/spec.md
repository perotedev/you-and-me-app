## REMOVED Requirements

### Requirement: First-access step
**Reason**: Duplicated "Name on first sign-in" in `user-auth`, which already asks for the name and the gender (shown as the style) before any other screen, and "Palette changes right away" in `app-theme`.
**Migration**: See `user-auth` "Name on first sign-in".

### Requirement: Onboarding without a couple
**Reason**: Onboarding is the app's only onboarding, described by `couple-space`, `couple-chapters` and `couple-invite`.
**Migration**: See `couple-space` "Onboarding into a couple" (create, optional stage, example name, required date) and "Restoring a deleted space", `couple-invite` "Accepting an invite" and "Refusing unusable invites", and `app-settings` "Settings before the couple's space".

### Requirement: Invite link
**Reason**: Duplicated "Invite link before sign-in" in `couple-invite`.
**Migration**: `couple-invite` "Invite link before sign-in" now keeps the code in the browser, discards it for a member of a couple and clears it after a join attempt and on sign-out.

### Requirement: Inviting the partner
**Reason**: Inviting is part of `couple-invite`.
**Migration**: Moved to "Invite panel" in `couple-invite`.

### Requirement: Only the right person acts
**Reason**: Duplicated the access rules of `couple-space` ("One couple per person, two members per couple", "Member-only access") and `couple-invite` ("Creating an invite", "Delivering the invite").
**Migration**: See those requirements, and the "Invite for another couple" scenario of "Invite panel" in `couple-invite`.
