import type { RawPanel, Panel } from './types';
import {
  type PanelDetectConfig,
  type ReadingOrderConfig,
  DEFAULT_PANEL_DETECT_CONFIG,
} from './config';

/** What ordering needs to know about the page besides its panels. */
export interface PageShape {
  /** Page width divided by height. Unknown is treated as a single page. */
  aspect?: number | null;
}

interface PanelWithId extends RawPanel {
  id: string;
}

/** A panel shrunk by {@link separateOverlaps}, which remembers its detected box. */
interface TrimmedPanel extends PanelWithId {
  box: RawPanel;
  /** Its box reaches up into the box of a panel above it, e.g. over a slanted edge. */
  underSlant: boolean;
}

/**
 * Assign RTL manga reading order to raw detected panels.
 *
 * Strategy: first shrink overlapping boxes until they no longer overlap (see
 * {@link separateOverlaps}), then recursive XY-cut (binary space partition). At
 * each step we score every candidate cut line and take the best *separating* one:
 *
 *   0. Two-page spread (`page.aspect` is landscape): split at the spine first,
 *      so the right page is read completely before the left one. A panel that
 *      crosses the spine blocks this split; the rules below then peel it off
 *      and the spine is tried again inside each remaining group.
 *   *  Two four-panel strips side by side (see {@link fourPanelStrips}): read
 *      the right strip top to bottom, then the left one.
 *   1. Tall right-hand column first: when a clean vertical cut isolates a
 *      single panel on the right spanning effectively the full height of the
 *      region (see {@link isTallRightColumn}), take it — RTL reads that column
 *      before the top strip and rows to its left, so it must beat the
 *      horizontal preference below.
 *   2. Otherwise prefer a HORIZONTAL cut (a full-width split). Manga reads row
 *      by row, so the group above the cut is read entirely before the group
 *      below. Exception: when that cut would slice through a panel although a
 *      clean column gutter exists, the panels are columns rather than rows, so
 *      take the gutter (see {@link slantedRowCut}).
 *   3. Otherwise take a VERTICAL cut (a full-height split). RTL: the group to
 *      the RIGHT of the cut is read entirely before the group to the left.
 *      One exception, below a slanted row: see {@link higherUnderSlant}.
 *   4. If no valid cut exists on either axis, fall back to tournament source selection over the pairwise
 *      reads-before relation (see {@link inseparable} / {@link isRow}): a
 *      slanted row stays together and reads right-to-left, while offset/tucked
 *      pairs read top-first.
 *
 * A candidate cut is scored by how much it straddles panels, measured *relative
 * to each panel's own extent* on the cut axis (see {@link bestValidCut}): a cut
 * is valid only when no panel is clipped by more than `maxStraddleRatio` of its
 * own size, and a straddled panel snaps to the side holding the majority of its
 * area. This subsumes the old clean-gutter test (a perfectly clean gutter is
 * just the zero-straddle case) and the old centre-of-mass fallback, so a panel
 * poking slightly across a row boundary no longer forces a fragile guess.
 *
 * Each group recurses independently, so a tall panel that spans several rows of
 * its neighbours naturally reads as its own column rather than being forced into
 * a single row with panels it doesn't actually sit beside. This is what fixes
 * the 3-column "tall middle panel" layout (right column top-to-bottom, then the
 * tall middle, then the left column top-to-bottom).
 */
export function assignReadingOrder(
  rawPanels: RawPanel[],
  config: PanelDetectConfig = DEFAULT_PANEL_DETECT_CONFIG,
  page: PageShape = {},
): Panel[] {
  const ro = config.readingOrder;
  if (rawPanels.length === 0) {
    return [];
  }

  const panels: PanelWithId[] = rawPanels.map((p, i) => ({
    ...p,
    id: `p${i + 1}`,
  }));

  const orderedIds: string[] = [];
  const isSpread = (page.aspect ?? 0) >= ro.spreadMinAspect;
  xyCut(separateOverlaps(panels, ro), ro, orderedIds, isSpread);

  const orderById = new Map(orderedIds.map((id, i) => [id, i + 1]));
  return panels
    .map((p) => ({ ...p, readingOrder: orderById.get(p.id)! }))
    .sort((a, b) => a.readingOrder - b.readingOrder);
}

/**
 * Shrink overlapping boxes until they no longer overlap, for the cut search
 * only: callers still get the detected geometry back.
 *
 * Detected boxes are upright, so panels divided by a slanted line overlap, and
 * an inset or a panel laid over a backdrop sits inside its host's box. Each
 * overlapping pair is parted along the side that costs the least, measured
 * against the two panels' own size. Two neighbours meet halfway; when one mostly
 * covers the other, only the larger gives way. An inset low in its host is parted
 * below or to the left of it, so the host reads first.
 *
 * Every pair is judged on the detected boxes, never on partly trimmed ones, so
 * the result does not depend on input order.
 */
function separateOverlaps(panels: PanelWithId[], ro: ReadingOrderConfig): TrimmedPanel[] {
  const trimmed = panels.map((p) => ({
    left: p.x,
    top: p.y,
    right: hi(p, 'x'),
    bottom: hi(p, 'y'),
    underSlant: false,
  }));

  panels.forEach((a, i) => {
    panels.forEach((b, j) => {
      if (i === j) return;
      const xOverlap = overlap(a, b, 'x');
      const yOverlap = overlap(a, b, 'y');
      if (xOverlap <= 0 || yOverlap <= 0) return;

      const [small, large] = a.width * a.height < b.width * b.height ? [a, b] : [b, a];
      const isInset = xOverlap * yOverlap >= ro.insetMinInside * small.width * small.height;
      const cost = (depth: number, sizeA: number, sizeB: number): number =>
        isInset ? (depth / Math.max(sizeA, sizeB)) ** 2 : depth ** 2 / (sizeA * sizeB);

      // Cost of putting `a` on each side of `b`.
      let toRight = cost(hi(b, 'x') - a.x, a.width, b.width);
      let toLeft = cost(hi(a, 'x') - b.x, a.width, b.width);
      let below = cost(hi(b, 'y') - a.y, a.height, b.height);
      let above = cost(hi(a, 'y') - b.y, a.height, b.height);
      if (isInset && cy(small) > large.y + ro.lowInsetMin * large.height) {
        if (small === a) toRight = above = Infinity;
        else toLeft = below = Infinity;
      }

      const edge = (mine: number, theirs: number, mySize: number, theirSize: number): number => {
        const mostlyCovered =
          Math.abs(mine - theirs) >= ro.coveredMinRatio * Math.min(mySize, theirSize);
        if (!mostlyCovered) return (mine + theirs) / 2;
        return mySize > theirSize ? theirs : mine;
      };
      const t = trimmed[i];
      const cheapest = Math.min(toRight, toLeft, below, above);
      if (cheapest === toRight) {
        t.left = Math.max(t.left, edge(a.x, hi(b, 'x'), a.width, b.width));
      } else if (cheapest === toLeft) {
        t.right = Math.min(t.right, edge(hi(a, 'x'), b.x, a.width, b.width));
      } else if (cheapest === below) {
        t.underSlant = true;
        t.top = Math.max(t.top, edge(a.y, hi(b, 'y'), a.height, b.height));
      } else {
        t.bottom = Math.min(t.bottom, edge(hi(a, 'y'), b.y, a.height, b.height));
      }
    });
  });

  return panels.map((p, i) => {
    const t = trimmed[i];
    const width = t.right - t.left;
    const height = t.bottom - t.top;
    // Trimmed from both sides to almost nothing: keep the detected extent.
    return {
      ...p,
      ...(width > MIN_TRIMMED_RATIO * p.width && { x: t.left, width }),
      ...(height > MIN_TRIMMED_RATIO * p.height && { y: t.top, height }),
      box: p,
      underSlant: t.underSlant,
    };
  });
}

type Axis = 'x' | 'y';

const lo = (p: RawPanel, axis: Axis): number => (axis === 'x' ? p.x : p.y);
const hi = (p: RawPanel, axis: Axis): number => (axis === 'x' ? p.x + p.width : p.y + p.height);
/** Length shared by two panels along `axis`; negative when there is a gap. */
const overlap = (a: RawPanel, b: RawPanel, axis: Axis): number =>
  Math.min(hi(a, axis), hi(b, axis)) - Math.max(lo(a, axis), lo(b, axis));

/** Smallest share of its own width or height a trimmed panel may keep. */
const MIN_TRIMMED_RATIO = 0.1;

/** Float-comparison slack for ranking cuts and for treating a near-zero
 * straddle as clean. */
const EPS = 1e-9;

interface Cut {
  /** Panels on the smaller-coordinate side (top for 'y', left for 'x'). */
  first: TrimmedPanel[];
  /** Panels on the larger-coordinate side (bottom for 'y', right for 'x'). */
  second: TrimmedPanel[];
  /** Largest fraction any single panel is clipped by this cut (0 = clean). */
  maxClipped: number;
  /** Signed gutter width at the cut: positive = a real gap, negative =
   * boxes overlap across the line. Used only as a tie-break (wider is better). */
  gap: number;
  /** Normalised position of the cut line (the gutter midpoint). */
  at: number;
}

/**
 * Recursively cut a group of panels and append leaf ids to `out` in reading
 * order. `spread` means the group may still hold panels from both pages of a
 * two-page spread.
 */
function xyCut(
  panels: TrimmedPanel[],
  ro: ReadingOrderConfig,
  out: string[],
  spread: boolean,
): void {
  if (panels.length === 1) {
    out.push(panels[0].id);
    return;
  }

  if (spread) {
    const spine = bestValidCut(
      panels,
      'x',
      ro.spineMaxClip,
      (cut) => Math.abs(cut.at - 0.5) <= ro.spineTolerance,
    );
    if (spine) {
      xyCut(spine.second, ro, out, false);
      xyCut(spine.first, ro, out, false);
      return;
    }
  }

  const strips = fourPanelStrips(panels, ro);
  if (strips) {
    strips.forEach((strip) => xyCut(strip, ro, out, false));
    return;
  }

  // Tall right-hand column exception: a clean vertical cut that isolates a
  // single, effectively full-height panel on the right wins over the row
  // split. RTL reads that column before the strip/rows to its left, so the
  // horizontal preference below must not peel a top strip off first.
  const v = bestValidCut(panels, 'x', ro.maxStraddleRatio);
  const columnFirst = v !== null && isTallRightColumn(v, panels, ro);

  // Prefer the least-straddle horizontal cut: manga reads row by row, top first.
  const h = columnFirst ? null : bestValidCut(panels, 'y', ro.maxStraddleRatio);
  // A clean row cut stands. One that slices a panel is only trusted when there is
  // no clean column gutter either; otherwise look for a slanted row line first.
  const hIsClean = h !== null && h.maxClipped <= ro.cleanCutMaxClip;
  const vIsClean = v !== null && v.maxClipped <= ro.cleanCutMaxClip;
  const rows = columnFirst || hIsClean || (h && !vIsClean) ? h : slantedRowCut(panels, ro);
  if (rows) {
    xyCut(rows.first, ro, out, spread);
    xyCut(rows.second, ro, out, spread);
    return;
  }

  const early = v ? higherUnderSlant(v, ro) : null;
  if (early) {
    out.push(early.id);
    xyCut(
      panels.filter((p) => p !== early),
      ro,
      out,
      spread,
    );
    return;
  }

  // Otherwise the least-straddle vertical cut: RTL, right group first.
  if (v) {
    xyCut(v.second, ro, out, spread);
    xyCut(v.first, ro, out, spread);
    return;
  }

  // Genuinely inseparable region (mutual overlap, no dominant axis): order by
  // tournament source selection over the pairwise reads-before relation so the
  // recursion still terminates with a permutation-invariant order.
  inseparable(panels, ro, out);
}

/**
 * Does `cut` (a vertical cut) peel off a single right-hand panel that spans
 * effectively the full height of the region? Requires the cut to be clean
 * (zero straddle) so a column merely *near* a gutter cannot hijack a genuine
 * row layout — the verified row/banner pages all fail one of the three
 * conditions (multi-panel right group, straddled cut, or a short right panel).
 */
function isTallRightColumn(cut: Cut, panels: TrimmedPanel[], ro: ReadingOrderConfig): boolean {
  if (cut.maxClipped > ro.cleanCutMaxClip || cut.second.length !== 1) return false;
  const top = Math.min(...panels.map((p) => lo(p, 'y')));
  const bottom = Math.max(...panels.map((p) => hi(p, 'y')));
  return cut.second[0].height >= ro.tallColumnMinHeightRatio * (bottom - top);
}

/** The two groups on either side of a row line: read `first`, then `second`. */
type RowSplit = Pick<Cut, 'first' | 'second'>;

/** How many slopes {@link slantedRowCut} tries on each side of level. */
const SLOPE_STEPS = 60;

/**
 * Split the group along one straight, possibly slanted, row line, or return null
 * when no line fits and the panels are therefore columns.
 *
 * A box ends where a slanted line is lowest along the panel's width, and the box
 * under it starts where the line is highest, so every panel facing the line says
 * at which height it passes one of its corners. Rows make all those corners agree
 * on one line. Columns whose gaps sit at different heights do not.
 *
 * Both groups must be about as wide as the whole region, or a steep line could
 * always part a left column from a right one.
 */
function slantedRowCut(panels: TrimmedPanel[], ro: ReadingOrderConfig): RowSplit | null {
  const minWidth = ro.rowMinWidthRatio * spanWidth(panels);
  let best: RowSplit | null = null;
  let bestMisfit = ro.rowLineTolerance;

  for (let step = -SLOPE_STEPS; step <= SLOPE_STEPS; step++) {
    const slope = (step / SLOPE_STEPS) * ro.rowLineMaxSlope;
    // Heights with the slant taken out: where the line crosses the page's left edge.
    const level = (y: number, x: number): number => y - slope * x;
    const bottomOf = ({ box }: TrimmedPanel): number =>
      level(hi(box, 'y'), slope > 0 ? hi(box, 'x') : box.x);
    const topOf = ({ box }: TrimmedPanel): number => level(box.y, slope > 0 ? box.x : hi(box, 'x'));

    const sorted = [...panels].sort(
      (a, b) => level(cy(a.box), cx(a.box)) - level(cy(b.box), cx(b.box)) || cx(b.box) - cx(a.box),
    );
    for (let k = 1; k < sorted.length; k++) {
      const first = sorted.slice(0, k);
      const second = sorted.slice(k);
      if (Math.min(spanWidth(first), spanWidth(second)) < minWidth) continue;

      const heights = [
        ...first.filter((p) => !first.some((q) => isBelow(q, p, ro))).map(bottomOf),
        ...second.filter((p) => !second.some((q) => isBelow(p, q, ro))).map(topOf),
      ];
      const misfit = (Math.max(...heights) - Math.min(...heights)) / 2;
      if (misfit < bestMisfit - EPS) {
        best = { first, second };
        bestMisfit = misfit;
      }
    }
  }
  return best;
}

const spanWidth = (panels: RawPanel[]): number =>
  Math.max(...panels.map((p) => hi(p, 'x'))) - Math.min(...panels.map((p) => p.x));

/** Is `a` lower than `b` and in the same column, so that it hides `b` from a line below? */
const isBelow = (a: RawPanel, b: RawPanel, ro: ReadingOrderConfig): boolean =>
  cy(a) > cy(b) && overlap(a, b, 'x') > ro.cleanCutMaxClip * Math.min(a.width, b.width);

/**
 * Below a row that ends in a slanted line, the left column can start well above
 * the right one. If its top panel is also mostly over before the right column
 * gets going, that panel is read first; returns it, or null. Columns that start
 * at different heights without a slant above them still read right to left.
 */
function higherUnderSlant(v: Cut, ro: ReadingOrderConfig): TrimmedPanel | null {
  const topOf = (group: TrimmedPanel[]): TrimmedPanel =>
    group.reduce((top, p) =>
      p.box.y < top.box.y || (p.box.y === top.box.y && cx(p.box) > cx(top.box)) ? p : top,
    );
  const left = topOf(v.first);
  const right = topOf(v.second);
  const startsHigher = right.box.y - left.box.y > ro.higherStartMin;
  const beside =
    overlap(left.box, right.box, 'y') >
    ro.rowOverlapMinRatio * Math.min(left.box.height, right.box.height);
  return left.underSlant && startsHigher && !beside ? left : null;
}

/**
 * Two four-panel strips side by side, as [right, left], or null. Their boxes
 * form a plain grid, which would otherwise read row by row. What gives strips
 * away is exactly two columns of four panels, all the same height, stacked with
 * hardly any gap.
 */
function fourPanelStrips(
  panels: TrimmedPanel[],
  ro: ReadingOrderConfig,
): [TrimmedPanel[], TrimmedPanel[]] | null {
  if (panels.length !== 8) return null;
  const v = bestValidCut(panels, 'x', ro.cleanCutMaxClip);
  if (v === null || v.first.length !== 4) return null;
  const heights = panels.map((p) => p.box.height);
  if (Math.min(...heights) < ro.stripMinMatchRatio * Math.max(...heights)) return null;
  const isStrip = (column: TrimmedPanel[]): boolean => {
    const byTop = [...column].sort((a, b) => a.y - b.y);
    return byTop.every((p, i) => {
      if (i === 0) return true;
      const above = byTop[i - 1];
      return (
        Math.abs(overlap(p.box, above.box, 'y')) <= ro.stripMaxGap &&
        overlap(p, above, 'x') >= ro.stripMinMatchRatio * Math.max(p.width, above.width)
      );
    });
  };
  return isStrip(v.first) && isStrip(v.second) ? [v.second, v.first] : null;
}

/**
 * Evaluate a candidate cut at position `p` on `axis`.
 *
 * Each panel's interval `[lo, hi]` is classified against `p`:
 *   - `hi <= p`  → fully before the cut → `first`.
 *   - `lo >= p`  → fully after the cut  → `second`.
 *   - otherwise it straddles: `portionLow = (p - lo) / (hi - lo)`; the panel is
 *     clipped by `min(portionLow, 1 - portionLow)` of its own extent and snaps
 *     to the side holding the majority of its area (`portionLow > 0.5 → first`).
 *
 * Returns the partition, the largest per-panel clipped fraction, the signed
 * gutter width, and the gutter-midpoint position.
 */
function evaluateCut(panels: TrimmedPanel[], axis: Axis, p: number): Cut {
  const first: TrimmedPanel[] = [];
  const second: TrimmedPanel[] = [];
  let maxClipped = 0;

  for (const panel of panels) {
    const l = lo(panel, axis);
    const h = hi(panel, axis);
    if (h <= p) {
      first.push(panel);
    } else if (l >= p) {
      second.push(panel);
    } else {
      const portionLow = (p - l) / (h - l);
      const clipped = Math.min(portionLow, 1 - portionLow);
      if (clipped > maxClipped) maxClipped = clipped;
      if (portionLow > 0.5) first.push(panel);
      else second.push(panel);
    }
  }

  // Gutter measured between the two assigned groups; midpoint is the cut line.
  const maxHiFirst = first.length ? Math.max(...first.map((pp) => hi(pp, axis))) : p;
  const minLoSecond = second.length ? Math.min(...second.map((pp) => lo(pp, axis))) : p;
  return {
    first,
    second,
    maxClipped,
    gap: minLoSecond - maxHiFirst,
    at: (maxHiFirst + minLoSecond) / 2,
  };
}

/**
 * Best separating cut along `axis`, or null if none is valid.
 *
 * Tries a candidate at every panel edge.
 * A cut counts only when it places at least one panel on each side and clips no
 * panel by more than `maxStraddleRatio` of that panel's own extent. Among the
 * valid cuts it returns the one with the smallest `maxClipped` (a perfectly
 * clean gutter, `maxClipped == 0`, always wins), breaking ties in favour of the
 * wider gutter and, failing that, the geometrically earlier cut position
 * (smaller `at`) — never input order, so the choice is a function of geometry
 * alone. `accept` can rule out cuts, e.g. to look only near the spine.
 */
function bestValidCut(
  panels: TrimmedPanel[],
  axis: Axis,
  maxStraddleRatio: number,
  accept?: (cut: Cut) => boolean,
): Cut | null {
  let best: Cut | null = null;

  for (const at of panels.flatMap((p) => [lo(p, axis), hi(p, axis)])) {
    const cut = evaluateCut(panels, axis, at);
    if (cut.first.length === 0 || cut.second.length === 0) continue;
    if (cut.maxClipped > maxStraddleRatio + EPS) continue;
    if (accept && !accept(cut)) continue;
    if (
      best === null ||
      cut.maxClipped < best.maxClipped - EPS ||
      (Math.abs(cut.maxClipped - best.maxClipped) <= EPS &&
        (cut.gap > best.gap + EPS ||
          (Math.abs(cut.gap - best.gap) <= EPS && cut.at < best.at - EPS)))
    ) {
      best = cut;
    }
  }

  return best;
}

/**
 * Do two panels sit beside each other as a "row" (read right-to-left) rather
 * than "stacked" (read top first)? Two conditions, both required:
 *
 *   1. The shorter panel sees the other beside it for most of its height —
 *      their vertical overlap exceeds `rowOverlapMinRatio` of the shorter
 *      panel's height. A slanted row's boxes overlap in Y almost entirely even
 *      when a diagonal divider makes them overlap in X too, while a banner
 *      over the row beneath it (or a diagonally offset pair, which reads
 *      top-left first) overlaps only fractionally.
 *   2. The majority of the right panel's width extends beyond the left
 *      panel's right edge — the same majority-snap principle
 *      {@link evaluateCut} uses. When most of the right panel sits over the
 *      left one's X range it is tucked beside a dominant neighbour, and the
 *      pair reads top-first like a stack, not right-first like a row.
 */
function isRow(a: TrimmedPanel, b: TrimmedPanel, ro: ReadingOrderConfig): boolean {
  const yOverlap = overlap(a, b, 'y');
  if (yOverlap <= ro.rowOverlapMinRatio * Math.min(a.height, b.height)) return false;
  const right = a.x + a.width / 2 >= b.x + b.width / 2 ? a : b;
  const xOverlap = overlap(a, b, 'x');
  return xOverlap < 0.5 * right.width;
}

const cx = (p: RawPanel): number => p.x + p.width / 2;
const cy = (p: RawPanel): number => p.y + p.height / 2;

/**
 * Terminal for a region no axis-aligned cut can cleanly separate — e.g. a
 * full-width panel whose box overlaps the row below because of a slanted edge,
 * which clips a neighbour just past the straddle budget and defeats the cut
 * search on both axes.
 *
 * Every pair gets a reads-before direction from the rule that survives the
 * overlap which defeated the cut search:
 *   - a row pair (see {@link isRow}) reads right-to-left — the larger centre-X
 *     first;
 *   - otherwise the pair is stacked and reads top-first — the smaller centre-Y
 *     first, which also reads a diagonally offset pair top-left first.
 *
 * That relation is a tournament but NOT a total order — `isRow` is not
 * transitive (a tall panel can be "in a row with" each of several tiers that
 * are stacked relative to one another), so feeding it straight into
 * `Array.sort` hands the outcome to whichever comparisons the sort algorithm
 * happens to make, i.e. to input order. Instead we emit panels by repeated
 * source selection: take the panel that loses to no remaining panel. When the
 * tournament is acyclic that source is unique at every step, so the order is
 * the unique total order consistent with ALL pairwise comparisons —
 * permutation-invariant by construction. A cycle (rotational pinwheel) has no
 * source; then the fewest-losses panel wins, with geometric tie-breaks
 * (higher, then more right, then smaller) so the choice is still a function of
 * geometry alone.
 */
function inseparable(panels: TrimmedPanel[], ro: ReadingOrderConfig, out: string[]): void {
  const before = (a: TrimmedPanel, b: TrimmedPanel): boolean =>
    isRow(a, b, ro) ? cx(a) > cx(b) : cy(a) < cy(b);

  // Selection key: fewest losses first, then higher / more-right / smaller
  // geometry. If every component ties the boxes are identical and either
  // order yields the same geometric sequence.
  const key = (losses: number, p: TrimmedPanel): number[] => [
    losses,
    cy(p),
    -cx(p),
    p.height,
    p.width,
  ];
  const keyLess = (a: number[], b: number[]): boolean => {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] < b[i];
    }
    return false;
  };

  const remaining = [...panels];
  while (remaining.length > 0) {
    let pick = remaining[0];
    let pickKey: number[] | null = null;
    for (const cand of remaining) {
      let losses = 0;
      for (const other of remaining) {
        if (other !== cand && before(other, cand)) losses++;
      }
      const candKey = key(losses, cand);
      if (pickKey === null || keyLess(candKey, pickKey)) {
        pick = cand;
        pickKey = candKey;
      }
    }
    out.push(pick.id);
    remaining.splice(remaining.indexOf(pick), 1);
  }
}
