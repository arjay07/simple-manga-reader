## ADDED Requirements

### Requirement: Search the library
The library page SHALL filter series as the user types, matching every word against title and author, ignoring case and accents.

#### Scenario: No match
- **WHEN** no series matches the search
- **THEN** the page says so and offers to show the whole library

### Requirement: Filter by reading status
The library page SHALL offer All, Reading, Unread and Finished filters with counts for the active profile. A series is finished when all its volumes are finished, and unread when none has progress.

#### Scenario: Filtering to finished series
- **WHEN** user selects Finished
- **THEN** only series whose every volume is finished are shown

### Requirement: Sort the library
The library page SHALL sort by title, last read or newest volumes, and remember the choice on that device.

#### Scenario: Returning to the library
- **WHEN** user chose "Last read" and later reopens the library
- **THEN** series are still sorted by last read
