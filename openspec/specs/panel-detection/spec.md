## Purpose

Server-side manga panel detection using ML (YOLO) models, providing APIs to detect panel bounding boxes, classify page types, and extract page images from PDF volumes.

## Requirements

### Requirement: Panel detection API endpoint

The system SHALL expose a `POST /api/panel-detect` endpoint that accepts a series ID, volume ID, page number, and list of detection methods, and returns detected panels for that page.

#### Scenario: Successful detection with both methods

- **WHEN** a POST request is sent with valid `seriesId`, `volumeId`, `page`, and `methods: ["contour", "ml"]`
- **THEN** the response SHALL contain a `results` object with keys for each requested method, each containing the panel detection output

#### Scenario: Single method requested

- **WHEN** a POST request is sent with `methods: ["contour"]`
- **THEN** the response SHALL contain results only for the `contour` method

#### Scenario: Invalid volume or page

- **WHEN** a POST request references a non-existent series, volume, or out-of-range page number
- **THEN** the response SHALL return a 400 or 404 error with a descriptive message

#### Scenario: ML model not available

- **WHEN** the ML method is requested but the ONNX model file is not downloaded
- **THEN** the system SHALL attempt to download the model, or return an error indicating the model is unavailable with instructions

### Requirement: Normalized panel output schema

Each detection method SHALL output panels using normalized coordinates (0-1 range relative to page dimensions) so results are resolution-independent.

#### Scenario: Panel coordinate format

- **WHEN** a panel is detected on a page of any resolution
- **THEN** each panel object SHALL contain `x`, `y`, `width`, `height` as floating-point values between 0 and 1, where (0,0) is the top-left corner

#### Scenario: Output fields per panel

- **WHEN** a panel is detected
- **THEN** the panel object SHALL include: `id` (string), `readingOrder` (integer, 1-based), `x`, `y`, `width`, `height` (normalized floats), and `confidence` (float 0-1)

### Requirement: Page type classification

Each detection result SHALL classify the page type based on detected panels.

#### Scenario: Multiple panels detected

- **WHEN** two or more panels are detected on a page
- **THEN** the `pageType` SHALL be `"panels"`

#### Scenario: No panels or single full-page panel detected

- **WHEN** zero panels are detected, or one panel covers more than 90% of the page area
- **THEN** the `pageType` SHALL be `"full-bleed"` or `"cover"`

#### Scenario: Mostly blank page

- **WHEN** the page has very little content (below a defined threshold)
- **THEN** the `pageType` SHALL be `"blank"`

### Requirement: Contour/gutter detection method

The system SHALL implement a contour-based panel detection method using gutter projection analysis.

#### Scenario: Regular grid layout

- **WHEN** a page has clearly defined white gutters between rectangular panels
- **THEN** the contour method SHALL detect each panel as a separate bounding box

#### Scenario: Full-bleed page with no gutters

- **WHEN** a page has no significant white gutters (full art page)
- **THEN** the contour method SHALL return the entire page as a single panel with `pageType` of `"full-bleed"`

#### Scenario: Processing pipeline

- **WHEN** the contour method is invoked on a page image
- **THEN** the system SHALL convert to grayscale, apply adaptive thresholding, compute row/column projections, detect gutter peaks, and recursively split the page into panel regions

### Requirement: ML-based detection method

The system SHALL implement an ML-based panel detection method using a YOLOv11 ONNX model.

#### Scenario: Model inference pipeline

- **WHEN** the ML method is invoked on a page image
- **THEN** the system SHALL resize the image to the model's expected input size, run ONNX inference, filter results to the `frame` class, apply non-maximum suppression, and return bounding boxes as panels

#### Scenario: Confidence filtering

- **WHEN** the model produces detections with varying confidence scores
- **THEN** only detections above a minimum confidence threshold (default 0.5) SHALL be included in the output

### Requirement: RTL reading order via recursive spatial partitioning

The system SHALL compute reading order for detected panels using a recursive spatial partitioning algorithm that supports right-to-left manga reading direction. At each recursion step the system SHALL choose the separating cut (horizontal or vertical) that minimizes how much it straddles any panel, where straddle is measured as the clipped fraction of that panel's own extent on the cut axis. A panel straddled by the chosen cut SHALL be assigned to the side holding the majority of its area. A clean vertical cut that isolates a single effectively full-height panel on the right SHALL take precedence over a horizontal cut (the right-hand column is read first, RTL). A region SHALL become a leaf only when it contains a single panel or is genuinely inseparable.

#### Scenario: Regular grid with simple rows

- **WHEN** panels form clear horizontal rows
- **THEN** rows SHALL be processed top-to-bottom, and panels within each row SHALL be ordered right-to-left

#### Scenario: Panel spanning multiple sub-rows

- **WHEN** a tall panel occupies the full height alongside smaller stacked panels
- **THEN** the algorithm SHALL select a vertical cut separating the tall panel from the sub-rows, process the right side first (RTL), recurse into the sub-rows, then process the left side

#### Scenario: Staggered / offset rows

- **WHEN** panels almost form rows but a panel is offset so that it straddles where the row-separating gutter would fall, and the straddle is at most `maxStraddleRatio` of that panel's height, and either no clean vertical gutter exists or one straight, possibly slanted, line fits between the two rows
- **THEN** the algorithm SHALL still take the horizontal cut, assign the straddling panel to the side holding the majority of its area, and SHALL NOT fall back to an undirected positional sort

#### Scenario: Uneven columns beside a clean gutter

- **WHEN** the best horizontal cut slices a panel, a clean vertical gutter separates the panels into columns, and no straight or slanted row line fits between them
- **THEN** the algorithm SHALL take the vertical gutter and read the right column before the left

#### Scenario: Two-page spread

- **WHEN** the page is wider than tall (`page_aspect` at or above `spreadMinAspect`) and a clean vertical gutter lies near its middle
- **THEN** the algorithm SHALL order all panels of the right page before any panel of the left page
- **AND** a page of unknown shape SHALL be ordered as a single page

#### Scenario: Diagonal staircase

- **WHEN** panels descend diagonally, each overlapping the next in both axes, with no perfectly clean horizontal or vertical gutter
- **THEN** the algorithm SHALL select the cut with the least relative straddle, peeling panels in reading order (the panel that lies mostly earlier in reading order on the chosen side first), and recurse — producing top-to-bottom, right-to-left order along the staircase

#### Scenario: Cut selection by minimum straddle

- **WHEN** more than one separating cut exists for a region
- **THEN** the algorithm SHALL prefer the cut with the smallest relative straddle, breaking ties in favor of a horizontal cut (rows before columns) and then the wider gutter

#### Scenario: Slanted top row is kept together

- **WHEN** the top tier is two (or more) panels that overlap in their vertical extent but are clearly separated left-to-right (a slanted/diagonally-cut row)
- **THEN** the algorithm SHALL treat them as a single row read right-to-left, and SHALL NOT split the row by isolating one panel above the others with a horizontal cut

#### Scenario: Overlapping boxes

- **WHEN** panel boxes overlap because of a slanted divider, an inset or a backdrop
- **THEN** the algorithm SHALL part each overlapping pair along its cheapest side before looking for cuts, and SHALL return the detected geometry unchanged

#### Scenario: Side-by-side four-panel strips

- **WHEN** a region is exactly two columns of four equally tall panels stacked with hardly any gap
- **THEN** the right strip SHALL be read top to bottom before the left strip

#### Scenario: Tall right-hand column reads before the strip to its left

- **WHEN** a tall, effectively full-height panel occupies the right-hand side of a region while a shorter strip and stacked rows occupy the left, separated from the column by a clean vertical gutter
- **THEN** the right-hand column SHALL be read first (RTL precedence), before the top strip and the rows to its left

#### Scenario: Genuinely inseparable region

- **WHEN** no horizontal or vertical cut can place at least one panel on each side without straddling some panel by more than `maxStraddleRatio`
- **THEN** the algorithm SHALL order the overlapping cluster deterministically by a per-pair rule keyed on vertical overlap — two panels are a row (right-to-left) when they overlap in Y for most of the shorter panel's height and the majority of the right panel's width extends past the left panel's right edge; otherwise they are stacked (the higher reads first) — guaranteeing termination

### Requirement: Reading tree output

The system SHALL output a `readingTree` structure that captures the recursive spatial partition hierarchy alongside the flat `panels` array.

#### Scenario: Tree structure for grid layout

- **WHEN** a page is partitioned by a horizontal cut followed by vertical cuts
- **THEN** the `readingTree` SHALL reflect the cut hierarchy with `cut` (direction), `at` (normalized position), and child nodes (`top`/`bottom` or `left`/`right`)

#### Scenario: Leaf node

- **WHEN** a partition region contains exactly one panel
- **THEN** the tree node SHALL be a leaf referencing the panel's `id`

### Requirement: Processing time tracking

Each detection result SHALL include the time taken for processing.

#### Scenario: Timing output

- **WHEN** a detection method completes
- **THEN** the result SHALL include `processingTimeMs` as an integer representing elapsed milliseconds

### Requirement: Page image in response

The API response SHALL include the rendered page image for client-side overlay display.

#### Scenario: Image format

- **WHEN** a detection request completes successfully
- **THEN** the response SHALL include a `pageImage` field containing the page rendered as a base64-encoded JPEG or PNG string

### Requirement: Standalone page image extraction endpoint

The system SHALL expose a `GET /api/panel-detect/page-image` endpoint for extracting a page image without running panel detection.

#### Scenario: Standalone page image extraction

- **WHEN** a GET request is made to `/api/panel-detect/page-image` with query parameters `seriesId`, `volumeId`, and `page`
- **THEN** the response SHALL return the page rendered as a base64-encoded JPEG string along with `imageWidth` and `imageHeight`, without running panel detection

#### Scenario: Invalid parameters for page image

- **WHEN** a GET request to `/api/panel-detect/page-image` has an invalid volume ID or out-of-range page number
- **THEN** the response SHALL return a 400 or 404 error with a descriptive message

### Requirement: Panel detection accepts any registered volume format

Panel detection endpoints SHALL operate on volumes regardless of underlying file format (`pdf` or `cbz`), routing page-image acquisition through the format-agnostic page-source abstraction rather than calling PDF tools directly.

#### Scenario: Panel detection on a CBZ volume

- **WHEN** a `POST /api/panel-detect` request is sent referencing a volume whose `format` is `'cbz'` with a valid page number
- **THEN** the response SHALL contain panel detection results computed from the corresponding image entry in the archive

#### Scenario: Page-image endpoint for a CBZ volume

- **WHEN** a `GET /api/panel-detect/page-image` request is sent for a CBZ volume
- **THEN** the response SHALL include `pageImage` (base64-encoded JPEG), `imageWidth`, and `imageHeight` derived from the corresponding archive entry

#### Scenario: PDF behaviour preserved

- **WHEN** the same endpoints are called against a PDF volume
- **THEN** the responses SHALL match the existing PDF-path behaviour byte-for-byte (no regression)

#### Scenario: Out-of-range page number for CBZ

- **WHEN** a request specifies a page number greater than the count of image entries in a CBZ volume
- **THEN** the response SHALL return a 400 or 404 error with a descriptive message

### Requirement: Ordering is a separate stage from detection

Reading-order assignment SHALL be a distinct stage that consumes a set of panel boxes (`RawPanel[]`) and produces ordered `Panel[]` plus a reading tree. Detection and ordering SHALL be composable such that ordering can run over already-stored panel geometry without re-running detection.

#### Scenario: Detection followed by ordering

- **WHEN** detection produces panels for a page
- **THEN** the ordering stage SHALL be applied to those panels to produce the ordered `Panel[]` and reading tree

#### Scenario: Ordering runs independently of detection

- **WHEN** ordering is invoked over panel geometry that was stored by a prior detection run
- **THEN** ordered output SHALL be produced without invoking the detection model

#### Scenario: Ordering is a pure function of its inputs

- **WHEN** the ordering stage is applied to the same panels with the same configuration
- **THEN** it SHALL return the same ordered `Panel[]` and reading tree every time, independent of detection, the database, or the filesystem

### Requirement: Reading-order behaviour is pinned by tests

The reading-order algorithm's observable behaviour SHALL be covered by a test suite consisting of labelled correctness fixtures (each asserting the expected reading order for a described layout), a golden snapshot of current output, and a real-page regression suite that pins confirmed correct orders from actual library pages. Any change to the ordering algorithm SHALL be reflected as a deliberate update to the affected fixture with a stated justification.

#### Scenario: Labelled fixture asserts expected order

- **WHEN** the ordering stage is run against a labelled fixture layout
- **THEN** the produced panel id order SHALL equal the fixture's documented `expected` order

#### Scenario: Real-page regression fixture asserts a confirmed order

- **WHEN** the ordering stage is run against a real-page regression fixture whose correct order was human-confirmed
- **THEN** the produced panel id order SHALL equal the fixture's confirmed `expectedOrder`, and a fixture marked as a known failure SHALL flip to a passing assertion once a fix lands

#### Scenario: Structural invariants hold for any layout

- **WHEN** the ordering stage is run against any set of input panels
- **THEN** the output SHALL contain exactly the input panels with each id appearing once, `readingOrder` values forming a contiguous `1..N`, and the reading tree referencing exactly the returned panel ids

#### Scenario: Algorithm fix updates fixtures deliberately

- **WHEN** an ordering-algorithm fix changes the output for some layout
- **THEN** the affected labelled/golden/regression fixture SHALL be updated deliberately with a stated justification, and unaffected fixtures SHALL remain unchanged
