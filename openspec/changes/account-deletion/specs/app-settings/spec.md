## MODIFIED Requirements

### Requirement: Settings order
Settings SHALL show its sections in this order, each only when it applies: the couple's details (name, start date, partner, edit and leave), inviting the partner (only while the couple has no partner and can still invite one), the person's profile (their photo and name), the app language, the appearance (the person's gender: "Male", "Female" or "Other", which sets the app colors and can be changed but not cleared), and the account (the signed-in e-mail, "Sign out" and, below it, "Delete account"). A signed-out person SHALL see only the language section.

#### Scenario: Member with a partner
- **GIVEN** a member of a couple with both members
- **WHEN** they open Settings
- **THEN** they see the couple's details first, then their profile, then the language, then the appearance, then the account, and no invite section

#### Scenario: Member waiting for the partner
- **GIVEN** a member whose partner has not joined yet
- **WHEN** they open Settings
- **THEN** they see the couple's details, then how to invite the partner, then their profile, then the language, then the appearance, then the account

#### Scenario: Signed-in person without a couple
- **GIVEN** a signed-in person in onboarding
- **WHEN** they open Settings
- **THEN** they see their profile, then the language, then the appearance, then the account

#### Scenario: Signed-out person
- **GIVEN** a person on the sign-in screen
- **WHEN** they open Settings
- **THEN** they see only the language section

#### Scenario: Account section
- **GIVEN** any signed-in person
- **WHEN** they open Settings
- **THEN** the account section shows their e-mail, "Sign out" and, below it, "Delete account"
