## MODIFIED Requirements

### Requirement: Notifications permission

Turning notifications on SHALL ask the browser's permission. If the permission is refused,
the setting SHALL stay off and the app SHALL say how to allow it in the browser settings.
The setting SHALL be "Notifications on this device" in the Celebrations section: turning it
on registers that browser for web push, and on iPhone, where web push works only in the
installed app, it SHALL say to install the app first.

#### Scenario: Permission refused
- **GIVEN** a member who turns notifications on
- **WHEN** they refuse the browser's permission
- **THEN** the setting stays off and the app explains how to allow notifications later

#### Scenario: Web
- **GIVEN** a member using the app
- **WHEN** they open the Celebrations section of Settings
- **THEN** it shows "Notifications on this device", off until they turn it on on that
  device

#### Scenario: iPhone browser
- **GIVEN** a member in Safari on iPhone, without the app installed
- **WHEN** they open the Celebrations section
- **THEN** it says to install the app to get notifications and does not ask for permission

### Requirement: Notifications on the device

With notifications on and allowed, the device SHALL show one notification at about 9:00
local time on each day with a celebration, naming that day's celebrations in the member's
language. Days without a celebration SHALL get none. Tapping it SHALL open the
Celebrations page. Each reminder SHALL be built from the couple's dates and the member's
settings as they are on that day.

#### Scenario: Wedding anniversary
- **GIVEN** a member with notifications on and the wedding anniversary tomorrow
- **WHEN** it is about 9:00 tomorrow in their time zone
- **THEN** a notification on their device names the wedding anniversary and the years

#### Scenario: Opening the notification
- **GIVEN** a celebration notification on the device
- **WHEN** the member taps it
- **THEN** the app opens on the Celebrations page

#### Scenario: A deleted milestone
- **GIVEN** a milestone whose anniversary is tomorrow
- **WHEN** the milestone is deleted today
- **THEN** no notification about it is sent tomorrow

#### Scenario: Turning them off
- **GIVEN** a member with notifications on for a device
- **WHEN** they turn notifications off on that device
- **THEN** no further celebration notification appears on that device

### Requirement: Time zone and country from the web

When a signed-in member opens the app, it SHALL store the browser's time zone and region
in their profile when they differ from the stored ones, so that the daily e-mail and the
notifications go out at about 9:00 local time and name the couple's day of their country.
A browser that gives no region SHALL leave the stored country unchanged. A failed save
SHALL be retried on the next visit, without showing an error.

#### Scenario: Web-only member gets the e-mail
- **GIVEN** a member with the daily e-mail on and the dating anniversary today
- **WHEN** it is about 9:00 in the browser's time zone they last used
- **THEN** they receive the e-mail

#### Scenario: Moving to another time zone
- **GIVEN** a member whose stored time zone is America/Sao_Paulo
- **WHEN** they open the app in a browser set to Europe/Lisbon
- **THEN** their stored time zone becomes Europe/Lisbon
