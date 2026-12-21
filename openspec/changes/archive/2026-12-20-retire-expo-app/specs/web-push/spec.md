## MODIFIED Requirements

### Requirement: Send a test notification

A member with at least one registered device SHALL be able to send a test notification,
which SHALL arrive only on that member's own registered devices, in their language, and
SHALL open the app's Home when tapped. A device whose registration the push service
reports as gone SHALL be removed.

#### Scenario: Test arrives
- **GIVEN** a member who turned on notifications on their phone
- **WHEN** they choose "Send test notification" and close the app
- **THEN** a You & Me notification arrives on the phone, and tapping it opens the Home

#### Scenario: Partner is not notified
- **GIVEN** both members have turned on notifications
- **WHEN** one of them sends a test notification
- **THEN** only that member's devices receive it

#### Scenario: Expired device
- **GIVEN** a registered device whose subscription the push service reports as gone
- **WHEN** a test is sent
- **THEN** that device's registration is deleted and the other devices still receive the test
