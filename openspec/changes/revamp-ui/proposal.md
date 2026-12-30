## Why

Continue Reading listed finished volumes and could fill up with one series, pushing the library off a phone screen. The library had no way to find a series. Series pages repeated labels and showed raw markdown. The reader's settings could be cut off, and its controls did not match the rest of the app. Page counts came only from panel detection, so most volumes could never show progress or count as finished.

## What Changes

- Library: search, reading-status filters, sort, and per-series progress.
- Continue Reading: one compact card per series, replacing the hero card and its shelf. A finished volume gives way to the next one.
- Series page: cover, title and the continue button fit on the first phone screen. Admin actions move into a menu, and deleting asks for confirmation in a dialog that says what is lost.
- Reader: settings open as a scrollable sheet, and controls use the shared accent and touch-sized targets.
- Shared `Dialog`, `Switch`, `ProgressBar`, `PageHeader` and icon components, with accent colours that meet contrast in both themes.
- Page counts are saved when a volume is read, and filled in at startup for volumes already read.

## Capabilities

### New Capabilities

- `library-browsing`: searching, filtering and sorting the library.

### Modified Capabilities

- `library-progress-ui`: Continue Reading becomes one card per series; page counts no longer depend on panel detection.

## Impact

- UI under `src/app` and `src/components`; new helpers `src/lib/reading-status.ts`, `plain-description.ts` and `page-counts.ts`.
- `POST /api/progress` accepts an optional `totalPages`. No schema change.
- Does not overlap `decompose-manga-reader` or `decompose-admin-panels`, which remain to be done.
