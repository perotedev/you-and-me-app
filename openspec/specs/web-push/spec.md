# web-push Specification

## Purpose

Lets a member turn on web push notifications on each of their devices, in the installed app
on Android and iPhone and in the browser on computers, and send a test notification.

## Requirements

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

### Requirement: Send a test notification

A member with at least one registered device SHALL be able to send a test notification,
which SHALL arrive only on that member's own registered devices, in their language, and
SHALL open the preview's Home when tapped. A device whose registration the push service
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

### Requirement: Device registrations are private

A member SHALL be able to see, add and delete only their own device registrations in their
own couple. The test SHALL require a valid session. Registration addresses and keys SHALL
NOT be logged.

#### Scenario: Another member's devices
- **GIVEN** a member of a couple
- **WHEN** they try to read or delete their partner's or another couple's device registrations
- **THEN** they get nothing and nothing is deleted

#### Scenario: Former member
- **GIVEN** a person who left their couple
- **WHEN** they try to add a device registration for that couple
- **THEN** it is refused

#### Scenario: No session
- **WHEN** a request to send a test notification arrives without a valid session
- **THEN** it is refused with "not authenticated" and nothing is sent
