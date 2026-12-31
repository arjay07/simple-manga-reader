// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  create: vi.fn<(...a: unknown[]) => Promise<object>>(async () => ({})),
  detect: vi.fn<(buf: Buffer, opts: { confidence?: number }) => Promise<[]>>(async () => []),
}));

vi.mock('@/lib/admin-auth', () => ({ requireAdmin: () => null }));
vi.mock('@/lib/panel-detect/queue-processor', () => ({ queueProcessor: { create: mocks.create } }));
vi.mock('@/lib/panel-detect/detector', () => ({ getDetector: () => ({ detect: mocks.detect }) }));
vi.mock('@/lib/panel-detect/extract-page', async () => {
  const { default: sharp } = await import('sharp');
  const image = { width: 7, height: 10, channels: 3 as const, background: 'white' };
  return { extractPageAsImage: () => sharp({ create: image }).png().toBuffer() };
});
vi.mock('@/lib/settings', () => ({ getMangaDir: () => process.cwd() }));
vi.mock('@/lib/db', () => ({
  // Any file that exists will do: the page image is mocked
  getDb: () => ({
    prepare: () => ({
      get: () => ({ folder_name: '.', filename: 'package.json', page_count: 1, format: 'cbz' }),
    }),
  }),
}));

import { POST as postQueue } from '@/app/api/panel-queue/route';
import { POST as postDetect } from '@/app/api/panel-detect/route';
import { DEFAULT_PANEL_DETECT_CONFIG } from '@/lib/panel-detect/config';

const DEFAULT = DEFAULT_PANEL_DETECT_CONFIG.ml.confidence;
const post = (body: object) =>
  new NextRequest('http://localhost/api', { method: 'POST', body: JSON.stringify(body) });

beforeEach(() => {
  mocks.create.mockClear();
  mocks.detect.mockClear();
});

describe.each([
  ['nothing', {}, DEFAULT],
  ['null', { confidenceThreshold: null }, DEFAULT],
  ['0.25', { confidenceThreshold: 0.25 }, 0.25],
  ['0.7', { confidenceThreshold: 0.7 }, 0.7],
])('a request asking for a threshold of %s', (_name, body, expected) => {
  it(`queues with ${expected}`, async () => {
    const res = await postQueue(post({ seriesId: 1, volumeIds: [1], ...body }));
    expect(res.status).toBe(202);
    expect(mocks.create).toHaveBeenCalledWith(1, [1], expected, false);
  });

  it(`detects with ${expected}`, async () => {
    const res = await postDetect(post({ seriesId: 1, volumeId: 1, page: 1, ...body }));
    expect(res.status).toBe(200);
    expect(mocks.detect.mock.calls[0][1].confidence).toBe(expected);
  });
});
