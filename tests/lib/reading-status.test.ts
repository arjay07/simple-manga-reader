import { describe, it, expect } from 'vitest';
import {
  getNextUp,
  isVolumeFinished,
  summarizeSeries,
  toProgressMap,
  type StatusVolume,
} from '@/lib/reading-status';

const volumes: StatusVolume[] = [1, 2, 3].map((n) => ({
  id: n * 10,
  volume_number: n,
  page_count: 100,
}));

/** [volume id, page, minute it was read] */
const progress = (...rows: [number, number, number][]) =>
  toProgressMap(
    rows.map(([volume_id, current_page, minute]) => ({
      volume_id,
      current_page,
      page_count: 100,
      updated_at: `2026-01-01 00:${String(minute).padStart(2, '0')}:00`,
    })),
  );

describe('getNextUp', () => {
  it('returns null for a series with no volumes', () => {
    expect(getNextUp([], {})).toBeNull();
  });

  it('starts at the first volume when nothing was read', () => {
    expect(getNextUp(volumes, {})).toMatchObject({
      volume: { id: 10 },
      page: 1,
      state: 'start',
      lastRead: null,
    });
  });

  it('resumes the most recently read volume, not the furthest one', () => {
    const next = getNextUp(volumes, progress([10, 40, 5], [30, 7, 1]));
    expect(next).toMatchObject({ volume: { id: 10 }, page: 40, state: 'resume' });
  });

  it('moves on to the next volume once the latest is finished', () => {
    const next = getNextUp(volumes, progress([10, 100, 1]));
    expect(next).toMatchObject({ volume: { id: 20 }, page: 1, state: 'next' });
  });

  it('skips later volumes that are already finished', () => {
    const next = getNextUp(volumes, progress([20, 100, 1], [10, 100, 2]));
    expect(next).toMatchObject({ volume: { id: 30 }, state: 'next' });
  });

  it('keeps the saved page of a part-read next volume', () => {
    const next = getNextUp(volumes, progress([20, 12, 1], [10, 100, 2]));
    expect(next).toMatchObject({ volume: { id: 20 }, page: 12, state: 'resume' });
  });

  it('reports finished when nothing is left after the latest volume', () => {
    expect(getNextUp(volumes, progress([30, 100, 1]))).toMatchObject({
      volume: { id: 30 },
      state: 'finished',
    });
  });
});

describe('isVolumeFinished', () => {
  it('is false while the page count is unknown', () => {
    const unknown = { ...volumes[0], page_count: null };
    expect(isVolumeFinished(unknown, progress([10, 100, 1]))).toBe(false);
  });
});

describe('summarizeSeries', () => {
  it('distinguishes unread, reading and finished', () => {
    expect(summarizeSeries(volumes, {}).status).toBe('unread');
    expect(summarizeSeries(volumes, progress([10, 100, 1]))).toMatchObject({
      status: 'reading',
      finishedCount: 1,
    });
    expect(
      summarizeSeries(volumes, progress([10, 100, 1], [20, 100, 2], [30, 100, 3])).status,
    ).toBe('finished');
  });
});
