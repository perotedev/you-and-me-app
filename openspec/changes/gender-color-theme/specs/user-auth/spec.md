## MODIFIED Requirements

### Requirement: Name on first sign-in
After signing in, a person whose account has no name or no gender SHALL see the first-access step before reaching any other screen. The step asks for the name (1 to 80 characters, filled in when already known) and the gender ("Male", "Female" or "Other"), and both are required. A person whose account already has both MUST NOT see this step.

#### Scenario: First e-mail sign-in
- **GIVEN** a person signs in by e-mail link for the first time
- **WHEN** sign-in completes
- **THEN** the app asks for their name and gender, and after they enter both the home screen opens

#### Scenario: Name already known
- **GIVEN** a person signs in with a Google account that has a name, or an e-mail account that already has one, and their gender is already chosen
- **WHEN** sign-in completes
- **THEN** the home screen opens directly

#### Scenario: Empty name
- **GIVEN** the first-access step
- **WHEN** the person submits an empty name or one longer than 80 characters
- **THEN** the app says what is wrong and stays on the step

#### Scenario: Google account without a gender
- **GIVEN** a person signs in with Google for the first time
- **WHEN** sign-in completes
- **THEN** the step shows their Google name already filled in and asks for their gender

#### Scenario: No gender chosen
- **GIVEN** the first-access step with a valid name
- **WHEN** the person submits without choosing a gender
- **THEN** the app asks them to choose one and stays on the step

#### Scenario: Existing account without a gender
- **GIVEN** a person who already has a name and a couple but never chose a gender
- **WHEN** they open the app signed in
- **THEN** they see the step once, and after choosing they return to their space
