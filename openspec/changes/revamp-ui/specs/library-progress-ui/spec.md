## MODIFIED Requirements

### Requirement: Continue Reading section in library
The library page SHALL display a "Continue reading" section with at most one card per series, ordered by when each series was last read, in a horizontal scroll. Each card opens the volume to read next at its saved page.

#### Scenario: Latest volume is part-read
- **WHEN** the most recently read volume of a series is not finished
- **THEN** the series' card shows that volume and its saved page

#### Scenario: Latest volume is finished
- **WHEN** the most recently read volume of a series is finished and a later volume is not
- **THEN** the card shows the next unfinished volume, marked "Up next" if it has not been started

#### Scenario: Nothing left to read
- **WHEN** the most recently read volume is finished and no unfinished volume follows it
- **THEN** the series is not shown in the section

#### Scenario: User has no reading history
- **WHEN** user visits the library page with no saved progress
- **THEN** the "Continue reading" section is not displayed

## ADDED Requirements

### Requirement: Page counts do not depend on panel detection
The system SHALL record a volume's page count when a profile's progress in it is saved, and SHALL fill in missing counts for already-read volumes at startup without delaying the server. An existing count SHALL NOT be overwritten.

#### Scenario: Reading a volume that was never counted
- **WHEN** progress is saved for a volume with no page count
- **THEN** the page count reported by the reader is stored

#### Scenario: Upgrading with existing progress
- **WHEN** the server starts and a volume has progress but no page count
- **THEN** its pages are counted in the background
