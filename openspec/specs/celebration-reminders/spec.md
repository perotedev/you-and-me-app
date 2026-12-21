# celebration-reminders Specification

## Purpose

Reminds each partner of the couple's celebrations on the day: through web push
notifications on their devices and through a daily e-mail, each optional and chosen per person.

## Requirements

### Requirement: Reminder settings

Settings SHALL have a "Celebrations" section with, for the signed-in member: the
mesversário, notifications on this device, and the daily e-mail. Notifications SHALL start
off. The e-mail SHALL start on. Each choice SHALL apply only to that member.

#### Scenario: Partner keeps their choice
- **GIVEN** a couple where one member turns the daily e-mail off
- **WHEN** a celebration day comes
- **THEN** only the other member receives the e-mail

### Requirement: Notifications permission

Turning notifications on SHALL ask the device's permission. If the permission is refused,
the setting SHALL stay off and the app SHALL say how to allow it in the device or browser
settings. On the web the setting SHALL be "Notifications on this device" in the
Celebrations section: turning it on registers that browser for web push, and on iPhone,
where web push works only in the installed app, it SHALL say to install the app first.

#### Scenario: Permission refused
- **GIVEN** a member who turns notifications on
- **WHEN** they refuse the device's permission
- **THEN** the setting stays off and the app explains how to allow notifications later

#### Scenario: Web
- **GIVEN** a member using the app on the web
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
Celebrations screen.

On the phone app, notifications SHALL be scheduled on the phone, refreshed when the app
opens and when the couple's dates or the member's settings change, and cancelled when
turned off.

#### Scenario: Wedding anniversary
- **GIVEN** a member with notifications on and the wedding anniversary tomorrow
- **WHEN** tomorrow is 9:00 on their phone
- **THEN** a notification names the wedding anniversary and the years

#### Scenario: Opening the notification
- **GIVEN** a celebration notification on the device
- **WHEN** the member taps it
- **THEN** the app opens on the Celebrations screen

#### Scenario: A deleted milestone
- **GIVEN** a scheduled notification for a milestone's anniversary
- **WHEN** the milestone is deleted and the app is opened again
- **THEN** that notification is no longer scheduled

#### Scenario: Turning them off
- **GIVEN** a member with notifications scheduled
- **WHEN** they turn notifications off
- **THEN** no further celebration notification appears on that device

### Requirement: Daily e-mail

With the daily e-mail on, a member SHALL receive at most one e-mail per day, at about 9:00
in their time zone, only on days with a celebration. It SHALL list that day's
celebrations in the member's language and say how to turn the e-mail off in Settings. It
SHALL contain no photos and no links to photos.

#### Scenario: A celebration day
- **GIVEN** a member in São Paulo with the e-mail on and the couple's dating anniversary today
- **WHEN** it is about 9:00 in São Paulo
- **THEN** they receive one e-mail in their language naming the anniversary

#### Scenario: Nothing today
- **GIVEN** a member with the e-mail on and nothing to celebrate today
- **WHEN** the day passes
- **THEN** no e-mail is sent

#### Scenario: Never twice
- **GIVEN** a member who already received today's e-mail
- **WHEN** the job runs again on the same local day
- **THEN** no second e-mail is sent

#### Scenario: Turned off
- **GIVEN** a member who turned the daily e-mail off
- **WHEN** a celebration day comes
- **THEN** no e-mail is sent to them

### Requirement: Reminders follow the member's view

The reminders of a member SHALL contain the same celebrations their Home shows that day:
their mesversário setting and their country apply.

#### Scenario: Mesversário off
- **GIVEN** a member who turned the mesversário off and has the e-mail on
- **WHEN** a day comes whose only celebration is the mesversário
- **THEN** no e-mail and no notification is sent to them

### Requirement: Reminders only for the couple's members

Reminders SHALL be sent only to current members of the couple, about that couple's own
dates. A person who left the couple, or whose couple space was deleted, SHALL receive no
reminders about it, by e-mail or by notification, even from a device they registered while
a member. A member SHALL be able to read only their own records of sent e-mails and sent
notifications; another person, a non-member or a signed-out visitor SHALL NOT read them.

#### Scenario: Former partner
- **GIVEN** a person who left the couple and still has the e-mail on
- **WHEN** the couple's wedding anniversary comes
- **THEN** they receive no e-mail about it

#### Scenario: Former partner's device
- **GIVEN** a person who registered a browser for notifications and then left the couple
- **WHEN** the couple's wedding anniversary comes
- **THEN** that browser receives no reminder about it

#### Scenario: Reading someone else's record
- **GIVEN** a member of another couple, or the partner of the same couple
- **WHEN** they try to read a member's sent e-mail or notification records
- **THEN** they get no rows

### Requirement: The e-mail job is not open to users

The job that sends the daily e-mail and the web notifications SHALL accept only the
scheduler's secret. Any other call, including a signed-in member's, SHALL be refused
without sending anything. It SHALL log only counts, never names, addresses, device
addresses, keys or dates.

#### Scenario: A member calls the job
- **GIVEN** a signed-in member
- **WHEN** they call the e-mail job with their own session
- **THEN** the call is refused and nothing is sent

### Requirement: Notifications on the web

On the web, the server SHALL send the reminder by web push to each device the member
registered for the couple, at most once per member per local day, in the hourly job that
sends the daily e-mail, whether or not the member gets the e-mail. Turning notifications
off on a device SHALL unregister it. A device the push service reports as gone SHALL be
unregistered.

#### Scenario: Web reminder
- **GIVEN** a member in São Paulo who turned notifications on in the installed web app, and
  the couple's dating anniversary today
- **WHEN** it is about 9:00 in São Paulo
- **THEN** one notification in their language names the anniversary on that device

#### Scenario: Two devices
- **GIVEN** a member with notifications on in their phone's and their computer's browser
- **WHEN** a celebration day comes
- **THEN** each of the two devices shows the reminder once, and the job does not send it
  again that day

#### Scenario: Web reminder without the e-mail
- **GIVEN** a member who turned the daily e-mail off and notifications on
- **WHEN** a celebration day comes
- **THEN** they get the notification and no e-mail

#### Scenario: Nothing today on the web
- **GIVEN** a member with notifications on and nothing to celebrate today
- **WHEN** the day passes
- **THEN** no notification is sent

### Requirement: Time zone and country from the web

When a signed-in member opens the web app, it SHALL store the browser's time zone and
region in their profile when they differ from the stored ones, as the phone app does, so
that the daily e-mail and the notifications go out at about 9:00 local time and name the
couple's day of their country. A browser that gives no region SHALL leave the stored
country unchanged. A failed save SHALL be retried on the next visit, without showing an
error.

#### Scenario: Web-only member gets the e-mail
- **GIVEN** a member who has only used the web app, with the daily e-mail on and the
  dating anniversary today
- **WHEN** it is about 9:00 in the browser's time zone they last used
- **THEN** they receive the e-mail

#### Scenario: Moving to another time zone
- **GIVEN** a member whose stored time zone is America/Sao_Paulo
- **WHEN** they open the web app in a browser set to Europe/Lisbon
- **THEN** their stored time zone becomes Europe/Lisbon
