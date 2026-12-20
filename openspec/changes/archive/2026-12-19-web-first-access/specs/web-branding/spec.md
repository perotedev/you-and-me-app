# Spec Delta

## MODIFIED Requirements

### Requirement: Hearts background

The sign-in screen, the first-access step, onboarding and the full-screen messages shown
before the couple's space (error) SHALL show floating hearts over the whole screen, rising
from the bottom to the top behind the content, in the member's palette. The hearts SHALL NOT
take clicks or focus, and SHALL NOT be read by screen readers. With reduced motion, the
hearts SHALL rest scattered over the screen without moving.

#### Scenario: Background filled
- **GIVEN** a signed-out person on a phone
- **WHEN** the sign-in screen opens
- **THEN** hearts rise across the whole screen, above and below the card

#### Scenario: Reduced motion
- **GIVEN** a device set to reduce motion
- **WHEN** the sign-in screen opens
- **THEN** hearts rest scattered over the background and none of them move

#### Scenario: Not in a couple
- **GIVEN** a signed-in person with no couple
- **WHEN** onboarding opens
- **THEN** it shows over the hearts background
