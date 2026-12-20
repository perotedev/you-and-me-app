## ADDED Requirements

### Requirement: Reading the Drive's space

A member SHALL be able to ask the server for the space of their couple's connected Drive:
the Google account's storage limit (absent when unlimited) and usage, in bytes. The server
SHALL read it from Google with the connection's stored access and the existing
`drive.file` scope, and SHALL return only these two numbers. It MUST NOT return tokens,
file names or any other account data. A request with no connected Drive SHALL answer that
none is connected. A revoked access SHALL end the connection, as for uploads.

#### Scenario: Space read
- **GIVEN** Ana connected her Drive, which uses 3.2 GB of 15 GB
- **WHEN** Bia asks for the Drive's space
- **THEN** she receives the limit and the usage in bytes and nothing else

#### Scenario: No Drive connected
- **GIVEN** a couple with no connected Drive
- **WHEN** a member asks for the Drive's space
- **THEN** the server answers that no Drive is connected and calls no Google API

#### Scenario: Not signed in or not a member
- **GIVEN** a signed-out caller, or a signed-in person who is in no couple
- **WHEN** they ask for a Drive's space
- **THEN** the request is refused
