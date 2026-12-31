// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest';
import sharp from 'sharp';

const SIZE = 640;
type Box = { x: number; y: number; w: number; h: number; score: number };
const state = vi.hoisted(() => ({ boxes: [] as unknown[] }));

// Stands in for the model: emits `state.boxes` as frame detections in YOLO layout.
vi.mock('@/lib/panel-detect/onnx-session', () => ({
  getOrt: async () => ({ Tensor: class {} }),
  getSession: async () => ({
    run: async () => {
      const boxes = state.boxes as Box[];
      const n = boxes.length;
      const data = new Float32Array(8 * n);
      boxes.forEach((b, i) => {
        [b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 0, 0, b.score, 0].forEach((v, attribute) => {
          data[attribute * n + i] = v;
        });
      });
      return { output: { data, dims: [1, 8, n] } };
    },
  }),
}));

import { detectPanelsMl } from '@/lib/panel-detect/ml';
import { DEFAULT_PANEL_DETECT_CONFIG, type MlConfig } from '@/lib/panel-detect/config';

const page = (brightness: number) =>
  sharp({
    create: {
      width: SIZE,
      height: SIZE,
      channels: 3,
      background: { r: brightness, g: brightness, b: brightness },
    },
  })
    .png()
    .toBuffer();
const DARK = 40;
const WHITE = 255;

/** Tops of the detected panels, in model pixels. The boxes below all start at different heights. */
async function tops(boxes: Box[], brightness: number, ml: Partial<MlConfig> = {}, asked?: number) {
  state.boxes = boxes;
  const config = {
    ...DEFAULT_PANEL_DETECT_CONFIG,
    ml: { ...DEFAULT_PANEL_DETECT_CONFIG.ml, ...ml },
  };
  const { panels } = await detectPanelsMl(await page(brightness), asked, config);
  return panels.map((p) => Math.round(p.y * SIZE)).sort((a, b) => a - b);
}

beforeEach(() => {
  state.boxes = [];
});

describe('confidence', () => {
  const boxes = [
    { x: 0, y: 0, w: 640, h: 300, score: 0.9 },
    { x: 0, y: 320, w: 640, h: 320, score: 0.4 },
  ];

  it('uses the config when no threshold is passed, and the passed one otherwise', async () => {
    expect(await tops(boxes, DARK, { gapBackingConfidence: 0.95 })).toEqual([0]);
    expect(await tops(boxes, DARK, { gapBackingConfidence: 0.95 }, 0.3)).toEqual([0, 320]);
  });
});

describe('containmentExemptConfidence', () => {
  // The first box holds most of the second, higher-scoring one.
  const boxes = [
    { x: 0, y: 0, w: 640, h: 400, score: 0.8 },
    { x: 0, y: 260, w: 400, h: 200, score: 0.9 },
  ];

  it('keeps a confident box that overlaps a higher-scoring one', async () => {
    expect(await tops(boxes, DARK)).toEqual([0, 260]);
  });

  it('drops it when no box is exempt', async () => {
    expect(await tops(boxes, DARK, { containmentExemptConfidence: 1.01 })).not.toContain(0);
  });
});

describe('blankExemptConfidence', () => {
  const boxes = [{ x: 0, y: 0, w: 640, h: 640, score: 0.9 }];

  it('keeps a white panel the model is sure of', async () => {
    expect(await tops(boxes, WHITE)).toEqual([0]);
  });

  it('drops it when no box is exempt', async () => {
    expect(await tops(boxes, WHITE, { blankExemptConfidence: 1.01 })).toEqual([]);
  });
});

describe('gapBackingConfidence', () => {
  const top = { x: 0, y: 0, w: 640, h: 320, score: 0.9 };
  const weakBottom = { x: 0, y: 320, w: 640, h: 320, score: 0.1 };

  it('drops an inferred panel the model saw nothing in', async () => {
    expect(await tops([top], DARK)).toEqual([0]);
  });

  it('keeps an inferred panel backed by a weak box', async () => {
    expect(await tops([top, weakBottom], DARK)).toEqual([0, 320]);
  });

  it('keeps every inferred panel when null', async () => {
    expect(await tops([top], DARK, { gapBackingConfidence: null })).toEqual([0, 320]);
  });
});
