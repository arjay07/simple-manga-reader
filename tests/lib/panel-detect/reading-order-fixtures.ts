/**
 * Real-page reading-order regression fixtures.
 *
 * Each fixture freezes the actual ML-detected panel boxes (normalised AABBs) from a real manga page,
 * paired with the correct RTL reading order. Panels are listed in p1..pN order, matching the ids
 * `assignReadingOrder` assigns by input position, so `expectedOrder` references them by id.
 *
 * 'verified: true' = the order is human-confirmed (user, 2026-06-09);
 * a fixture for a newly found bug should set 'knownFailing: true' until a fix lands.
 *
 * Provenance: real ML-detected panel geometry captured from library pages (not committed).
 */

import type { RawPanel } from '@/lib/panel-detect/types';

export interface ReadingOrderFixture {
  name: string;
  description: string;
  /** True when the expected order is human-confirmed (not just a snapshot of current behaviour). */
  verified: boolean;
  /** Panel AABBs in p1..pN order (index i -> id `p${i+1}`). */
  panels: RawPanel[];
  /** Correct RTL reading order, by panel id. */
  expectedOrder: string[];
  /** Page width / height, when it matters (two-page spreads). */
  aspect?: number;
  /** True when the CURRENT assignReadingOrder gets this wrong (test uses it.fails). */
  knownFailing?: boolean;
}

const box = (x: number, y: number, width: number, height: number): RawPanel => ({
  x,
  y,
  width,
  height,
  confidence: 1,
});

export const READING_ORDER_FIXTURES: ReadingOrderFixture[] = [
  {
    name: 'verified: 017-bw.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.058482, 0.000613, 0.515484, 0.372359), // p1
      box(0.465058, 0.731567, 0.22127, 0.267415), // p2
      box(0.702395, 0.733406, 0.212366, 0.266354), // p3
      box(0.592004, 0, 0.152126, 0.317242), // p4
      box(0.219596, 0.730822, 0.231386, 0.268827), // p5
      box(0.759537, 0, 0.154809, 0.300821), // p6
      box(0.000125, 0.732108, 0.203773, 0.267892), // p7
      box(0.284885, 0.316043, 0.630736, 0.392394), // p8
      box(0.000517, 0.370939, 0.346839, 0.332455), // p9
    ],
    expectedOrder: ['p6', 'p4', 'p1', 'p8', 'p9', 'p3', 'p2', 'p5', 'p7'],
  },
  {
    name: 'verified: 017.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.058482, 0.000613, 0.515484, 0.372359), // p1
      box(0.465058, 0.731567, 0.22127, 0.267415), // p2
      box(0.702395, 0.733406, 0.212366, 0.266354), // p3
      box(0.592004, 0, 0.152126, 0.317242), // p4
      box(0.219596, 0.730822, 0.231386, 0.268827), // p5
      box(0.759537, 0, 0.154809, 0.300821), // p6
      box(0.000125, 0.732108, 0.203773, 0.267892), // p7
      box(0.284885, 0.316043, 0.630736, 0.392394), // p8
      box(0.000517, 0.370939, 0.346839, 0.332455), // p9
    ],
    expectedOrder: ['p6', 'p4', 'p1', 'p8', 'p9', 'p3', 'p2', 'p5', 'p7'],
  },
  {
    name: 'verified: 018-bw.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.392875, 0.567789, 0.55065, 0.431856), // p1
      box(0.08657, 0.000185, 0.349386, 0.191883), // p2
      box(0.084883, 0.220621, 0.419686, 0.315883), // p3
      box(0.085851, 0.568289, 0.290163, 0.368545), // p4
      box(0.331384, 0.730953, 0.182103, 0.267081), // p5
      box(0.386544, 0.000664, 0.613456, 0.54265), // p6
    ],
    expectedOrder: ['p6', 'p2', 'p3', 'p1', 'p5', 'p4'],
  },
  {
    name: 'verified: 018.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.507203, 0.00048, 0.491745, 0.553466), // p1
      box(0.046689, 0.0003, 0.452086, 0.149997), // p2
      box(0.047754, 0.172231, 0.452234, 0.300058), // p3
      box(0.587505, 0.754602, 0.349459, 0.245398), // p4
      box(0.046585, 0.415127, 0.534719, 0.584873), // p5
      box(0.590113, 0.507962, 0.407934, 0.222985), // p6
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p6', 'p4', 'p5'],
  },
  {
    name: 'verified: 019-bw.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.361789, 0, 0.548059, 0.300823), // p1
      box(0.000182, 0.53965, 0.911646, 0.401082), // p2
      box(0.056657, 0, 0.28557, 0.301867), // p3
      box(0.629538, 0.332251, 0.279497, 0.176365), // p4
      box(0.000106, 0.332926, 0.199213, 0.175558), // p5
      box(0.207365, 0.332829, 0.221646, 0.174666), // p6
      box(0.42708, 0.332987, 0.182172, 0.17476), // p7
    ],
    expectedOrder: ['p1', 'p3', 'p4', 'p7', 'p6', 'p5', 'p2'],
  },
  {
    name: 'verified: 019.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.688077, 0.377007, 0.272034, 0.549364), // p1
      box(0, 0.655457, 0.680499, 0.175608), // p2
      box(0.348537, 0.422051, 0.334099, 0.209721), // p3
      box(0.002431, 0.85299, 0.675297, 0.14701), // p4
      box(0, 0.244666, 0.843283, 0.266851), // p5
      box(0, 0.465061, 0.344731, 0.166762), // p6
      box(0.577124, 0.089843, 0.382597, 0.290207), // p7
      box(0, 0, 0.95013, 0.222939), // p8
    ],
    expectedOrder: ['p8', 'p7', 'p5', 'p1', 'p3', 'p6', 'p2', 'p4'],
  },
  {
    name: '022.png — slanted top row beside a tall right panel',
    description:
      'Both rows start with the right-hand panel. This OVERRIDES an order the user confirmed on ' +
      '2026-06-09 (p6, p5, p2, p1, p3, p4, p7). The new order was judged from the artwork by ' +
      'Claude on 2026-12-31 and still needs the user to confirm it.',
    verified: false,
    panels: [
      box(0.55812, 0.388317, 0.440652, 0.508345), // p1
      box(0.057078, 0.387653, 0.493175, 0.123672), // p2
      box(0.056922, 0.534398, 0.494989, 0.093898), // p3
      box(0.056869, 0.651524, 0.496202, 0.175963), // p4
      box(0.446636, 0.089959, 0.489878, 0.274447), // p5
      box(0.058703, 0, 0.655843, 0.364318), // p6
      box(0.057163, 0.772318, 0.880516, 0.227509), // p7
    ],
    expectedOrder: ['p5', 'p6', 'p1', 'p2', 'p3', 'p4', 'p7'],
  },
  {
    name: 'verified: 025.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.059404, 0, 0.665476, 0.220182), // p1
      box(0.056857, 0.506675, 0.882172, 0.187913), // p2
      box(0.057264, 0.241873, 0.325645, 0.241879), // p3
      box(0.73465, 0.090193, 0.203127, 0.393493), // p4
      box(0.391457, 0.241617, 0.335865, 0.242309), // p5
      box(0.05759, 0.610107, 0.939608, 0.389721), // p6
    ],
    expectedOrder: ['p4', 'p1', 'p5', 'p3', 'p2', 'p6'],
  },
  {
    name: 'verified: 037.png (current algorithm confirmed correct)',
    description:
      'Real ML-detected panels; current assignReadingOrder output confirmed correct by the user (2026-06-09).',
    verified: true,
    panels: [
      box(0.038958, 0.720856, 0.327853, 0.277443), // p1
      box(0.376842, 0.720229, 0.372857, 0.279499), // p2
      box(0.75993, 0.719664, 0.238788, 0.205911), // p3
      box(0.039139, 0.410808, 0.959564, 0.285217), // p4
      box(0.040126, 0.270226, 0.741786, 0.307824), // p5
      box(0.038704, 0.000205, 0.584482, 0.24936), // p6
      box(0.404181, 0.000084, 0.595819, 0.441835), // p7
    ],
    expectedOrder: ['p7', 'p6', 'p5', 'p4', 'p3', 'p2', 'p1'],
  },
  {
    name: 'dbs ch68 p008 — slanted full-width top panel (fixed by centroid fallback)',
    description:
      'Full-width top panel (p2) with a slanted bottom edge whose box overlaps the middle row. ' +
      'XY-cut used to scramble the middle row; the X-overlap inseparable fallback now reads it ' +
      'correctly. Correct RTL: top -> right -> centre -> left -> bottom.',
    verified: true,
    panels: [
      box(0.059729, 0.646916, 0.879669, 0.353084), // p1
      box(0.061269, 0, 0.878388, 0.325601), // p2
      box(0.059782, 0.220978, 0.301033, 0.402747), // p3
      box(0.620269, 0.302587, 0.37808, 0.319525), // p4
      box(0.370912, 0.265855, 0.241642, 0.357646), // p5
    ],
    expectedOrder: ['p2', 'p4', 'p5', 'p3', 'p1'],
  },
  {
    name: 'dbs-color v157 p45 — slanted 3-tier fight (fixed by Y-overlap row rule)',
    description:
      'Slanted/diagonal panels over three tiers. User-confirmed RTL order (2026-06-09): ' +
      'p1 "PREPARE TO DIE" (top-right) -> p2 "DAAAHH" (top-left) -> p4 Beerus-only (sits higher, ' +
      'mid-left) -> p3 Vegeta punch/miss (mid-centre, lower than p4) -> p6 Beerus punches Vegeta ' +
      '(bottom-right) -> p5 reverse shot, knocked back (bottom-left). No valid cut exists anywhere ' +
      'on this page; the inseparable fallback’s vertical-overlap row rule orders it.',
    verified: true,
    panels: [
      box(0.740851, 0.001328, 0.239149, 0.493215), // p1
      box(0.052665, 0.001328, 0.688185, 0.493215), // p2
      box(0.517569, 0.444751, 0.481157, 0.212603), // p3
      box(0.057041, 0.365774, 0.502989, 0.178509), // p4
      box(0.054759, 0.500833, 0.521023, 0.496898), // p5
      box(0.296087, 0.65484, 0.643882, 0.344923), // p6
    ],
    expectedOrder: ['p1', 'p2', 'p4', 'p3', 'p6', 'p5'],
  },
  {
    name: 'dbs-color v157 p176 — tall right-hand column read first (fixed by tall-column pre-pass)',
    description:
      'Top block has a tall right-hand column (p2) that the user confirmed reads FIRST (2026-06-09), ' +
      'then the left sub-block top-to-bottom (p1, p3, then row p4 right of p5), then two lower tiers ' +
      'right-to-left (p6,p7,p8 / p9,p10,p11). A clean vertical cut isolating the effectively ' +
      'full-height p2 now takes precedence over the horizontal cut that peeled the top strip first.',
    verified: true,
    panels: [
      box(0.06107, 0.000278, 0.527794, 0.141956), // p1
      box(0.597656, 0.090948, 0.343351, 0.375186), // p2
      box(0.061922, 0.165851, 0.525155, 0.105508), // p3
      box(0.33958, 0.294396, 0.248638, 0.170272), // p4
      box(0.062574, 0.294834, 0.266265, 0.170588), // p5
      box(0.448167, 0.489405, 0.494917, 0.230743), // p6
      box(0.214895, 0.490007, 0.222417, 0.230454), // p7
      box(0.062222, 0.490045, 0.14197, 0.22915), // p8
      box(0.489382, 0.742623, 0.453484, 0.257177), // p9
      box(0.266979, 0.743551, 0.211399, 0.256449), // p10
      box(0.060923, 0.744036, 0.197501, 0.255964), // p11
    ],
    expectedOrder: ['p2', 'p1', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11'],
  },
  // Judged from the artwork by Claude (2026-12-31) and not checked by a person.
  {
    name: 'Dragon Ball volume id 34 p72',
    description: 'Panels stacked beside a taller one: the right column is finished first.',
    verified: false,
    panels: [
      box(0.1358, 0.0801, 0.7311, 0.3649), // p1
      box(0.133, 0.311, 0.4639, 0.3678), // p2
      box(0.6041, 0.4148, 0.314, 0.5852), // p3
      box(0.1305, 0.6632, 0.4646, 0.2691), // p4
    ],
    expectedOrder: ['p1', 'p3', 'p2', 'p4'],
  },
  {
    name: 'Witch Hat Atelier volume id 421 p113',
    description: 'Panels stacked beside a taller one: the right column is finished first.',
    verified: false,
    panels: [
      box(0.7293, 0.0703, 0.1893, 0.218), // p1
      box(0.5318, 0.0701, 0.1803, 0.2173), // p2
      box(0.5297, 0.3086, 0.3881, 0.1591), // p3
      box(0.0955, 0.0699, 0.4171, 0.5244), // p4
      box(0.5287, 0.4887, 0.3886, 0.1073), // p5
      box(0.7733, 0.6147, 0.1428, 0.316), // p6
      box(0.3235, 0.614, 0.4382, 0.3142), // p7
      box(0.0006, 0.6135, 0.3065, 0.3865), // p8
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p5', 'p4', 'p6', 'p7', 'p8'],
  },
  {
    name: 'Dragon Ball Super volume id 209 p208',
    description: 'Panels stacked beside a taller one: the right column is finished first.',
    verified: false,
    panels: [
      box(0.6138, 0.0346, 0.2262, 0.3095), // p1
      box(0.1624, 0.0965, 0.4458, 0.1247), // p2
      box(0.1605, 0.2403, 0.4483, 0.1035), // p3
      box(0.1618, 0.3625, 0.6785, 0.1267), // p4
      box(0.1618, 0.5099, 0.2959, 0.0747), // p5
      box(0.6687, 0.5107, 0.1715, 0.3043), // p6
      box(0.4659, 0.5105, 0.1963, 0.3049), // p7
      box(0.162, 0.6053, 0.2968, 0.2095), // p8
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p6', 'p7', 'p5', 'p8'],
  },
  {
    name: 'Bleach (Color) volume id 386 p86',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.5182, 0.0014, 0.4814, 0.5004), // p1
      box(0.3185, 0.0927, 0.153, 0.3081), // p2
      box(0.031, 0.0906, 0.3253, 0.3508), // p3
      box(0.7961, 0.4016, 0.2037, 0.5975), // p4
      box(0.5195, 0.4495, 0.3744, 0.5505), // p5
      box(0.2431, 0.4093, 0.2282, 0.245), // p6
      box(0.0296, 0.4379, 0.2463, 0.2073), // p7
      box(0.0302, 0.6602, 0.4417, 0.3373), // p8
    ],
    expectedOrder: ['p1', 'p4', 'p5', 'p2', 'p3', 'p6', 'p7', 'p8'],
  },
  {
    name: 'Demon Slayer volume id 100 p108',
    description: 'Two four-panel strips under a wide title: right strip first, then the left one.',
    verified: false,
    panels: [
      box(0.02, 0.02, 0.96, 0.088), // p1
      box(0.5251, 0.109, 0.3869, 0.2074), // p2
      box(0.1233, 0.108, 0.3937, 0.2067), // p3
      box(0.5239, 0.3178, 0.3874, 0.2035), // p4
      box(0.1239, 0.3162, 0.3909, 0.2037), // p5
      box(0.5201, 0.5226, 0.3916, 0.2041), // p6
      box(0.1246, 0.52, 0.3908, 0.2059), // p7
      box(0.5204, 0.7305, 0.3914, 0.2013), // p8
      box(0.1242, 0.7266, 0.3924, 0.2044), // p9
    ],
    expectedOrder: ['p1', 'p2', 'p4', 'p6', 'p8', 'p3', 'p5', 'p7', 'p9'],
  },
  {
    name: 'Bleach (Color) volume id 385 p66',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.6371, 0.0921, 0.3304, 0.2848), // p1
      box(0.5293, 0.0935, 0.1391, 0.3016), // p2
      box(0.2051, 0.0013, 0.2702, 0.4185), // p3
      box(0.0365, 0.0731, 0.1856, 0.1978), // p4
      box(0.036, 0.2686, 0.1745, 0.1501), // p5
      box(0.5295, 0.3529, 0.4394, 0.3046), // p6
      box(0.2332, 0.4446, 0.2429, 0.179), // p7
      box(0.0366, 0.4457, 0.1912, 0.1781), // p8
      box(0.5292, 0.6157, 0.4372, 0.3099), // p9
      box(0.1908, 0.6495, 0.2848, 0.3375), // p10
      box(0.0218, 0.6513, 0.1916, 0.1297), // p11
      box(0.0001, 0.7669, 0.2003, 0.222), // p12
    ],
    expectedOrder: ['p1', 'p2', 'p6', 'p9', 'p3', 'p4', 'p5', 'p7', 'p8', 'p10', 'p11', 'p12'],
  },
  {
    name: 'Naruto volume id 312 p113',
    description:
      'The far-right column is finished before the big left panel, but loose boxes look like rows.',
    verified: false,
    aspect: 1.5,
    knownFailing: true,
    panels: [
      box(0.817, 0.0007, 0.1828, 0.3709), // p1
      box(0.8175, 0.4014, 0.1822, 0.1432), // p2
      box(0.8179, 0.5749, 0.1819, 0.1618), // p3
      box(0, 0, 0.7876, 0.7488), // p4
      box(0.8175, 0.7643, 0.1824, 0.2346), // p5
      box(0.5571, 0.7008, 0.2259, 0.2977), // p6
      box(0.3777, 0.7419, 0.0922, 0.2568), // p7
      box(0.2948, 0.7574, 0.1014, 0.2405), // p8
      box(0.0001, 0.7516, 0.2863, 0.2469), // p9
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p5', 'p4', 'p6', 'p7', 'p8', 'p9'],
  },
  {
    name: 'Demon Slayer volume id 118 p190',
    description: 'Four-panel strips read column by column; the boxes alone look like a plain grid.',
    verified: false,
    knownFailing: true,
    panels: [
      box(0.02, 0.02, 0.96, 0.2129), // p1
      box(0.4899, 0.2331, 0.3791, 0.2285), // p2
      box(0.0942, 0.2329, 0.3703, 0.2293), // p3
      box(0.4891, 0.4637, 0.3796, 0.2213), // p4
      box(0.1181, 0.4665, 0.3458, 0.2156), // p5
      box(0.4867, 0.685, 0.381, 0.2355), // p6
      box(0.0922, 0.6832, 0.3727, 0.2373), // p7
    ],
    expectedOrder: ['p1', 'p2', 'p4', 'p6', 'p3', 'p5', 'p7'],
  },
  {
    name: 'Bleach (Color) volume id 385 p28',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.8234, 0.0924, 0.144, 0.2646), // p1
      box(0.529, 0.0919, 0.2896, 0.2656), // p2
      box(0.0324, 0.0029, 0.4415, 0.2482), // p3
      box(0.732, 0.3849, 0.2341, 0.212), // p4
      box(0.5302, 0.3855, 0.195, 0.2109), // p5
      box(0.0311, 0.2723, 0.442, 0.434), // p6
      box(0.5294, 0.6211, 0.4375, 0.3641), // p7
      box(0.1845, 0.7303, 0.2878, 0.196), // p8
      box(0.0319, 0.7302, 0.1475, 0.1953), // p9
    ],
    expectedOrder: ['p1', 'p2', 'p4', 'p5', 'p7', 'p3', 'p6', 'p8', 'p9'],
  },
  {
    name: 'Dragon Ball Super (Colored) volume id 235 p88',
    description: 'Panels stacked beside a taller one: the right column is finished first.',
    verified: false,
    panels: [
      box(0.3019, 0, 0.6382, 0.2272), // p1
      box(0.5883, 0.2491, 0.3511, 0.3091), // p2
      box(0.3029, 0.2497, 0.2747, 0.3097), // p3
      box(0, 0.0918, 0.296, 0.6199), // p4
      box(0.3024, 0.582, 0.6348, 0.1313), // p5
      box(0, 0.7316, 0.9396, 0.2656), // p6
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p5', 'p4', 'p6'],
  },
  {
    name: 'Dragon Ball Super volume id 209 p23',
    description: 'Panels stacked beside a taller one: the right column is finished first.',
    verified: false,
    panels: [
      box(0.6381, 0.0334, 0.2626, 0.2756), // p1
      box(0.1617, 0.096, 0.4709, 0.2126), // p2
      box(0.1603, 0.3289, 0.7402, 0.2004), // p3
      box(0.6172, 0.5479, 0.2827, 0.114), // p4
      box(0.6152, 0.6481, 0.2843, 0.1209), // p5
      box(0.3672, 0.5486, 0.2433, 0.2665), // p6
      box(0.1625, 0.5487, 0.196, 0.2639), // p7
      box(0.6154, 0.7583, 0.2845, 0.1181), // p8
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p8', 'p6', 'p7'],
  },
  {
    name: 'Bleach (Color) volume id 385 p121',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.7435, 0.0305, 0.2236, 0.2145), // p1
      box(0.5274, 0.0316, 0.2115, 0.2135), // p2
      box(0.7731, 0.27, 0.1947, 0.1041), // p3
      box(0.7726, 0.3985, 0.1953, 0.2305), // p4
      box(0.5278, 0.27, 0.239, 0.3592), // p5
      box(0, 0.0016, 0.4721, 0.3617), // p6
      box(0.2185, 0.3206, 0.2532, 0.1893), // p7
      box(0.0316, 0.2557, 0.2034, 0.258), // p8
      box(0.5278, 0.6532, 0.4388, 0.272), // p9
      box(0, 0.526, 0.4707, 0.4704), // p10
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p9', 'p6', 'p7', 'p8', 'p10'],
  },
  {
    name: 'Witch Hat Atelier volume id 418 p51',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.7739, 0.0013, 0.1866, 0.6561), // p1
      box(0.5526, 0.0718, 0.2144, 0.1838), // p2
      box(0.0412, 0.0665, 0.4086, 0.0815), // p3
      box(0.0433, 0.1601, 0.4061, 0.1249), // p4
      box(0.5523, 0.2768, 0.215, 0.3827), // p5
      box(0.02, 0.2768, 0.5323, 0.3827), // p6
      box(0.6504, 0.6774, 0.3091, 0.2553), // p7
      box(0.5515, 0.6767, 0.0911, 0.258), // p8
      box(0.3092, 0.6882, 0.1392, 0.2391), // p9
      box(0.1196, 0.6873, 0.1815, 0.2401), // p10
      box(0.041, 0.6884, 0.0715, 0.238), // p11
    ],
    expectedOrder: ['p1', 'p2', 'p5', 'p7', 'p8', 'p3', 'p4', 'p6', 'p9', 'p10', 'p11'],
  },
  {
    name: 'Bleach (Color) volume id 386 p74',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.5214, 0.0052, 0.4784, 0.6304), // p1
      box(0.3026, 0.0938, 0.1675, 0.2661), // p2
      box(0.1748, 0.0931, 0.1203, 0.2662), // p3
      box(0.0291, 0.0926, 0.1404, 0.2672), // p4
      box(0.2686, 0.3877, 0.2013, 0.2207), // p5
      box(0.0291, 0.3878, 0.2335, 0.2204), // p6
      box(0.5214, 0.6581, 0.4786, 0.3408), // p7
      box(0.243, 0.6347, 0.2263, 0.3629), // p8
      box(0, 0.6357, 0.2384, 0.3615), // p9
    ],
    expectedOrder: ['p1', 'p7', 'p2', 'p3', 'p4', 'p5', 'p6', 'p8', 'p9'],
  },
  {
    name: 'Bleach (Color) volume id 385 p110',
    description: 'Two-page spread: the right page is read before the left.',
    verified: false,
    aspect: 1.5,
    panels: [
      box(0.5202, 0.0006, 0.4798, 0.3184), // p1
      box(0.0302, 0.0907, 0.4418, 0.149), // p2
      box(0.5278, 0.3403, 0.4719, 0.1583), // p3
      box(0.5283, 0.4681, 0.44, 0.3572), // p4
      box(0.0003, 0.267, 0.4702, 0.7272), // p5
      box(0.7591, 0.8491, 0.2096, 0.1387), // p6
      box(0.529, 0.8497, 0.2245, 0.1483), // p7
    ],
    expectedOrder: ['p1', 'p3', 'p4', 'p6', 'p7', 'p2', 'p5'],
  },
  {
    name: 'Naruto volume id 303 p42',
    description:
      'Uneven boxes that are still rows: a tall top-left panel was only partly detected.',
    verified: false,
    panels: [
      box(0.6015, 0.0012, 0.3234, 0.3664), // p1
      box(0.0003, 0.0766, 0.3642, 0.1722), // p2
      box(0.5075, 0.3555, 0.4179, 0.2635), // p3
      box(0.0004, 0.4121, 0.4901, 0.2068), // p4
      box(0.6575, 0.6486, 0.2666, 0.3506), // p5
      box(0.2527, 0.6491, 0.3893, 0.3509), // p6
      box(0.0008, 0.649, 0.2356, 0.351), // p7
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
  },
  {
    name: 'Witch Hat Atelier volume id 419 p161',
    description: 'Uneven boxes that are still rows: the large centre picture was not detected.',
    verified: false,
    panels: [
      box(0.6991, 0.0005, 0.2997, 0.619), // p1
      box(0.1004, 0.067, 0.2587, 0.4658), // p2
      box(0.4869, 0.5486, 0.4287, 0.1898), // p3
      box(0.4863, 0.7589, 0.4298, 0.1712), // p4
      box(0.1009, 0.5486, 0.3735, 0.3819), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5'],
  },
  {
    name: 'Bleach (Color) volume id 331 p46',
    description: 'Uneven rows that a slanted gap makes look like two columns.',
    verified: false,
    panels: [
      box(0.6737, 0.0944, 0.2697, 0.2898), // p1
      box(0.0637, 0.0935, 0.5999, 0.2906), // p2
      box(0.5238, 0.4119, 0.4209, 0.1766), // p3
      box(0.5245, 0.6151, 0.4187, 0.2008), // p4
      box(0.0014, 0.4121, 0.5141, 0.3825), // p5
      box(0.5089, 0.8176, 0.4351, 0.1823), // p6
      box(0.0654, 0.7968, 0.434, 0.2032), // p7
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
  },
  {
    name: 'Witch Hat Atelier volume id 416 p70',
    description: 'An inset over the right side of the top panel reads before it.',
    verified: false,
    panels: [
      box(0.0831, 0.0044, 0.7915, 0.4471), // p1
      box(0.6945, 0.066, 0.2264, 0.3644), // p2
      box(0.0993, 0.4483, 0.823, 0.115), // p3
      box(0.5913, 0.5814, 0.3305, 0.3509), // p4
      box(0.4181, 0.5811, 0.161, 0.3517), // p5
      box(0.0976, 0.58, 0.3068, 0.4194), // p6
    ],
    expectedOrder: ['p2', 'p1', 'p3', 'p4', 'p5', 'p6'],
  },
  {
    name: 'Naruto volume id 278 p40',
    description: 'A row of four panels laid over a full-page backdrop, which reads last.',
    verified: false,
    panels: [
      box(0.6139, 0.0815, 0.3233, 0.2688), // p1
      box(0.4418, 0.0832, 0.1563, 0.2685), // p2
      box(0, 0.0935, 0.9969, 0.9065), // p3
      box(0.2781, 0.0843, 0.1484, 0.2659), // p4
      box(0, 0.0856, 0.265, 0.265), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p4', 'p5', 'p3'],
  },
  {
    name: 'Witch Hat Atelier volume id 416 p121',
    description: 'Two insets low on a large picture read after it, right one first.',
    verified: false,
    panels: [
      box(0.0983, 0.0653, 0.8229, 0.2263), // p1
      box(0.0845, 0.2907, 0.9146, 0.6835), // p2
      box(0.7628, 0.7306, 0.1585, 0.2072), // p3
      box(0.0995, 0.5005, 0.3207, 0.4992), // p4
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4'],
  },
  {
    name: 'Dragon Ball Super (Colored) volume id 233 p112',
    description: 'A tall right panel overlaps the panel beside it, so no straight cut parts them.',
    verified: false,
    panels: [
      box(0.0646, 0.0, 0.8789, 0.2493), // p1
      box(0.3158, 0.2729, 0.3855, 0.2767), // p2
      box(0.44, 0.2696, 0.5016, 0.6563), // p3
      box(0, 0.2738, 0.3048, 0.2766), // p4
      box(0.0013, 0.5727, 0.571, 0.142), // p5
      box(0.0003, 0.738, 0.5107, 0.262), // p6
    ],
    expectedOrder: ['p1', 'p3', 'p2', 'p4', 'p5', 'p6'],
  },
  {
    name: 'Dragon Ball Super (Colored) volume id 227 p16',
    description: 'Rows that a slanted gap makes look like columns.',
    verified: false,
    panels: [
      box(0.3077, 0, 0.6429, 0.6725), // p1
      box(0.0004, 0.0018, 0.5786, 0.7304), // p2
      box(0.475, 0.5724, 0.4763, 0.2467), // p3
      box(0.0017, 0.6656, 0.4668, 0.2606), // p4
      box(0.4759, 0.8422, 0.4747, 0.1577), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p5', 'p4'],
  },
  {
    name: 'Dragon Ball Super (Colored) volume id 219 p203',
    description: 'A steep slanted gap: the row above it is finished first.',
    verified: false,
    panels: [
      box(0.4232, 0, 0.576, 0.3691), // p1
      box(0.058, 0, 0.3572, 0.3684), // p2
      box(0.6479, 0.3933, 0.3503, 0.3086), // p3
      box(0.0593, 0.3928, 0.5796, 0.1087), // p4
      box(0.0584, 0.5247, 0.582, 0.3002), // p5
      box(0.3569, 0.6574, 0.6407, 0.3426), // p6
      box(0.0583, 0.7895, 0.357, 0.2103), // p7
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
  },
  {
    name: 'Naruto volume id 300 p128',
    description: 'Slanted rows of two, with neighbours starting at different heights.',
    verified: false,
    panels: [
      box(0.0764, 0, 0.922, 0.4186), // p1
      box(0.5496, 0.4298, 0.4494, 0.2272), // p2
      box(0.0778, 0.4104, 0.5396, 0.325), // p3
      box(0.5063, 0.6327, 0.4924, 0.2995), // p4
      box(0.0778, 0.7081, 0.4114, 0.2237), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5'],
  },
  {
    name: 'Dragon Ball Super volume id 201 p6',
    description: 'A right-hand pair with a wide panel below, all beside a tall left panel.',
    verified: false,
    panels: [
      box(0.7107, 0.2884, 0.098, 0.2668), // p1
      box(0.1672, 0.0147, 0.6393, 0.3512), // p2
      box(0.3265, 0.3046, 0.3776, 0.2505), // p3
      box(0.3286, 0.5727, 0.4806, 0.1479), // p4
      box(0.1683, 0.3607, 0.1542, 0.3125), // p5
    ],
    expectedOrder: ['p2', 'p1', 'p3', 'p4', 'p5'],
  },
  {
    name: 'Naruto volume id 296 p160',
    description: 'Three rows of panels with a slanted gap between the last two.',
    verified: false,
    panels: [
      box(0.6661, 0.0001, 0.3321, 0.3055), // p1
      box(0.5, 0, 0.1481, 0.3057), // p2
      box(0.0786, 0.0, 0.406, 0.3059), // p3
      box(0.6009, 0.335, 0.398, 0.3183), // p4
      box(0.3312, 0.337, 0.2512, 0.2889), // p5
      box(0.0793, 0.337, 0.2328, 0.2643), // p6
      box(0.6481, 0.6607, 0.3496, 0.272), // p7
      box(0.0809, 0.6125, 0.5503, 0.3204), // p8
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'],
  },
  {
    name: 'Naruto volume id 257 p87',
    description: 'An inset in the top left corner of a large picture is read before it.',
    verified: false,
    knownFailing: true,
    panels: [
      box(0.102, 0.0046, 0.8946, 0.7633), // p1
      box(0.0899, 0.0002, 0.4104, 0.3205), // p2
      box(0.0916, 0.3518, 0.4081, 0.4155), // p3
      box(0.5429, 0.797, 0.4549, 0.1239), // p4
      box(0.0906, 0.7969, 0.4354, 0.1247), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5'],
  },
  {
    name: 'Dragon Ball Super volume id 201 p107',
    description: 'The left panel of three is read after the slanted panel below it.',
    verified: false,
    knownFailing: true,
    panels: [
      box(0.191, 0.0139, 0.6426, 0.2975), // p1
      box(0.4758, 0.3288, 0.3581, 0.2197), // p2
      box(0.2745, 0.3285, 0.1934, 0.2638), // p3
      box(0.1916, 0.3293, 0.0768, 0.2794), // p4
      box(0.1881, 0.5092, 0.5811, 0.2115), // p5
    ],
    expectedOrder: ['p1', 'p2', 'p3', 'p4', 'p5'],
  },
];
