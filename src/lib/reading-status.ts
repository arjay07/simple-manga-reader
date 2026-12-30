import type { ProgressEntry, Volume } from '@/types';

/** Reading progress keyed by volume id. */
export type ProgressMap = Record<
  number,
  Pick<ProgressEntry, 'current_page' | 'page_count' | 'updated_at'>
>;

export type StatusVolume = Pick<Volume, 'id' | 'volume_number' | 'page_count'>;

export type SeriesStatus = 'unread' | 'reading' | 'finished';

export function toProgressMap(entries: ProgressEntry[]): ProgressMap {
  const map: ProgressMap = {};
  for (const { volume_id, current_page, page_count, updated_at } of entries) {
    map[volume_id] = { current_page, page_count, updated_at };
  }
  return map;
}

/** A volume counts as finished only once its page count is known and reached. */
export function isVolumeFinished(volume: StatusVolume, progress: ProgressMap): boolean {
  const entry = progress[volume.id];
  return entry != null && volume.page_count != null && entry.current_page >= volume.page_count;
}

export interface NextUp<V extends StatusVolume> {
  volume: V;
  page: number;
  /** `start`: nothing read yet. `resume`: part-way in. `next`: previous one finished. */
  state: 'start' | 'resume' | 'next' | 'finished';
  /** When this series was last read; null if never. */
  lastRead: string | null;
}

/**
 * Picks the volume to open for a series. `volumes` must be in reading order.
 * Starts from the most recently read volume; if that is finished, moves on to
 * the next one that isn't.
 */
export function getNextUp<V extends StatusVolume>(
  volumes: V[],
  progress: ProgressMap,
): NextUp<V> | null {
  if (volumes.length === 0) return null;

  let current = -1;
  volumes.forEach((volume, i) => {
    const entry = progress[volume.id];
    if (!entry) return;
    if (current < 0 || entry.updated_at >= progress[volumes[current].id].updated_at) current = i;
  });

  if (current < 0) return { volume: volumes[0], page: 1, state: 'start', lastRead: null };

  const volume = volumes[current];
  const { current_page: page, updated_at: lastRead } = progress[volume.id];
  if (!isVolumeFinished(volume, progress)) return { volume, page, state: 'resume', lastRead };

  const next = volumes.slice(current + 1).find((v) => !isVolumeFinished(v, progress));
  if (!next) return { volume, page, state: 'finished', lastRead };

  const nextPage = progress[next.id]?.current_page ?? 1;
  return { volume: next, page: nextPage, state: nextPage > 1 ? 'resume' : 'next', lastRead };
}

export interface SeriesSummary {
  status: SeriesStatus;
  finishedCount: number;
  lastRead: string | null;
}

export function summarizeSeries(volumes: StatusVolume[], progress: ProgressMap): SeriesSummary {
  const finishedCount = volumes.filter((v) => isVolumeFinished(v, progress)).length;
  const lastRead = getNextUp(volumes, progress)?.lastRead ?? null;
  const status =
    lastRead === null ? 'unread' : finishedCount === volumes.length ? 'finished' : 'reading';
  return { status, finishedCount, lastRead };
}
