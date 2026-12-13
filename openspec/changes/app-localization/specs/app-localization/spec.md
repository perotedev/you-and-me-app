# Spec Delta: app-localization

## Purpose

Let each person use the app in their own language (English, Brazilian Portuguese or Spanish),
with text, dates and numbers consistent with that language.

## ADDED Requirements

### Requirement: Supported languages
The app SHALL offer its full interface in English (en), Brazilian Portuguese (pt-BR) and Spanish (es). Every user-visible string MUST come from the translation catalogs.

#### Scenario: Interface in the active language
- **GIVEN** the active language is Spanish
- **WHEN** the user opens any screen
- **THEN** all interface text appears in Spanish

#### Scenario: Complete catalogs
- **GIVEN** the en, pt-BR and es catalogs
- **WHEN** the catalog check runs in CI
- **THEN** it fails if any key exists in one catalog and is missing from another

### Requirement: Automatic language detection
With no saved manual choice, the app SHALL use the first language in the device or browser preference list that matches a supported language by base language. If none matches, it MUST use English.

#### Scenario: Exact device language
- **GIVEN** a device set to pt-BR with no saved manual choice
- **WHEN** the app opens
- **THEN** the interface appears in Brazilian Portuguese

#### Scenario: Regional variant
- **GIVEN** a device set to es-MX or pt-PT with no saved manual choice
- **WHEN** the app opens
- **THEN** the interface appears in Spanish or Brazilian Portuguese, respectively

#### Scenario: Second language in the list
- **GIVEN** a device with the language list [fr-FR, es-ES]
- **WHEN** the app opens
- **THEN** the interface appears in Spanish

#### Scenario: Unsupported language
- **GIVEN** a device set only to French
- **WHEN** the app opens
- **THEN** the interface appears in English

### Requirement: Manual language selection
The app SHALL let the user choose en, pt-BR, es or "Use device language" in Settings. The choice MUST take effect immediately, without a restart, and MUST persist on the device across launches.

#### Scenario: Immediate switch
- **GIVEN** the app is in Portuguese
- **WHEN** the user picks English in Settings
- **THEN** the current and following screens appear in English without restarting the app

#### Scenario: Choice persists
- **GIVEN** the user picked Spanish on a pt-BR device
- **WHEN** they close and reopen the app
- **THEN** the interface is still in Spanish

#### Scenario: Back to device language
- **GIVEN** the user picked English on a pt-BR device
- **WHEN** they pick "Use device language"
- **THEN** the interface returns to Brazilian Portuguese and the manual choice is cleared

#### Scenario: Language names in their own language
- **GIVEN** the language list in Settings
- **WHEN** the user opens it in any language
- **THEN** each option appears in its own language (English, Português (Brasil), Español)

### Requirement: Fallback for missing strings
If a string does not exist in the active language's catalog, the app SHALL show the English version. The app MUST NOT show the string's internal key to the user.

#### Scenario: Untranslated string
- **GIVEN** a string that exists in English and is missing from the es catalog
- **WHEN** the app is in Spanish and shows that string
- **THEN** the string appears in English, not as its internal key

### Requirement: Date and number formatting
Dates, month names, weekdays and numbers SHALL be formatted according to the active language. When the device region shares the active language's base language, formatting MUST follow that region.

#### Scenario: Date in Portuguese
- **GIVEN** the active language is pt-BR
- **WHEN** the app shows the date February 14, 2026
- **THEN** it appears as 14/02/2026 or "14 de fevereiro de 2026", depending on the screen's format

#### Scenario: Date in English with device region
- **GIVEN** the active language is en and the device is set to en-US
- **WHEN** the app shows the date February 14, 2026 in short format
- **THEN** it appears as 2/14/2026

#### Scenario: Another language's region does not interfere
- **GIVEN** the user picked English on a pt-BR device
- **WHEN** the app shows a date
- **THEN** the date follows the English format, not the Brazilian one

#### Scenario: Number with the language's separators
- **GIVEN** the active language is pt-BR
- **WHEN** the app shows the number 1000.5
- **THEN** it appears as 1.000,5

### Requirement: Page language on web
On web, the document's `lang` attribute SHALL reflect the active language.

#### Scenario: Switching language on web
- **GIVEN** the app is open in the browser in Portuguese
- **WHEN** the user picks Español
- **THEN** the page's `lang` attribute becomes `es`
