# celebration-reminders Specification

## Purpose

Reminds each partner of the couple's celebrations on the day: through notifications
scheduled on their phone and through a daily e-mail, each optional and chosen per person.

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
the setting SHALL stay off and the app SHALL say how to allow it in the device settings. On
web the notifications setting SHALL NOT be offered.

#### Scenario: Permission refused
- **GIVEN** a member who turns notifications on
- **WHEN** they refuse the device's permission
- **THEN** the setting stays off and the app explains how to allow notifications later

#### Scenario: Web
- **GIVEN** a member using the app on web
- **WHEN** they open the Celebrations section of Settings
- **THEN** the notifications setting is not shown

### Requirement: Notifications on the device

With notifications on and allowed, the phone SHALL show one notification at 9:00 local time
on each day with a celebration, naming it in the member's language. Days without a
celebration SHALL get none. The schedule SHALL be refreshed when the app opens and when the
couple's dates or the member's settings change. Turning notifications off SHALL cancel the
scheduled ones.

#### Scenario: Wedding anniversary
- **GIVEN** a member with notifications on and the wedding anniversary tomorrow
- **WHEN** tomorrow is 9:00 on their phone
- **THEN** a notification names the wedding anniversary and the years

#### Scenario: Opening the notification
- **GIVEN** a celebration notification on the phone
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
reminders about it. A member SHALL be able to read only their own record of sent e-mails;
another person, a non-member or a signed-out visitor SHALL NOT read it.

#### Scenario: Former partner
- **GIVEN** a person who left the couple and still has the e-mail on
- **WHEN** the couple's wedding anniversary comes
- **THEN** they receive no e-mail about it

#### Scenario: Reading someone else's record
- **GIVEN** a member of another couple, or the partner of the same couple
- **WHEN** they try to read a member's sent e-mail records
- **THEN** they get no rows

### Requirement: The e-mail job is not open to users

The job that sends the daily e-mail SHALL accept only the scheduler's secret. Any other
call, including a signed-in member's, SHALL be refused without sending anything. It SHALL
log only counts, never names, addresses or dates.

#### Scenario: A member calls the job
- **GIVEN** a signed-in member
- **WHEN** they call the e-mail job with their own session
- **THEN** the call is refused and nothing is sent
