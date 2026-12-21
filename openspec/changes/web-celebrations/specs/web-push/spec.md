## MODIFIED Requirements

### Requirement: Turn on notifications on a device

A signed-in member SHALL be able to turn on notifications for the device they are using,
from the Celebrations section of Settings. The web app SHALL ask the browser for
permission only after the member chooses to turn them on, and SHALL then register the
device for that member and their couple. A registered device SHALL receive the member's
celebration reminders and their test notifications. On iPhone, where push works only in
the installed app, the web app SHALL say to install it first.

#### Scenario: Turn on
- **GIVEN** a member on a device that supports push, with notifications not yet asked
- **WHEN** they choose "Turn on notifications" and allow them
- **THEN** the device is registered and the page says notifications are on

#### Scenario: Permission refused
- **GIVEN** a member who refuses the browser's permission
- **WHEN** the prompt closes
- **THEN** nothing is registered and the page explains how to allow notifications in the browser settings

#### Scenario: iPhone not installed
- **GIVEN** a member in Safari on iPhone, without the app installed
- **WHEN** they open the notifications setting
- **THEN** it says to install the app first and does not ask for permission

#### Scenario: Turn off
- **GIVEN** a member with notifications on for this device
- **WHEN** they choose "Turn off notifications"
- **THEN** the device is no longer registered and receives no further reminders
