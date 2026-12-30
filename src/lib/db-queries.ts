import { getDb } from '@/lib/db';
import type {
  LibraryVolume,
  Profile,
  ProgressEntryWithSeries,
  Series,
  SeriesListItem,
  Volume,
} from '@/types';

export function getSeries(id: number | string): Series | undefined {
  return getDb()
    .prepare(
      'SELECT id, title, folder_name, cover_path, author, description, mangadex_id, kind, created_at FROM series WHERE id = ?',
    )
    .get(id) as Series | undefined;
}

export function getSeriesList(): SeriesListItem[] {
  return getDb()
    .prepare(
      `SELECT s.id, s.title, s.folder_name, s.cover_path, s.author, s.description, s.mangadex_id, s.kind, s.created_at,
              COUNT(v.id) AS volume_count
       FROM series s
       LEFT JOIN volumes v ON v.series_id = s.id
       GROUP BY s.id
       ORDER BY s.title`,
    )
    .all() as SeriesListItem[];
}

/**
 * Delete a series and every row that references it, in one transaction: either
 * all of it goes or none does. Foreign keys are enforced, so children go first.
 */
export function deleteSeries(id: number): void {
  const db = getDb();
  const volumeIds = 'SELECT id FROM volumes WHERE series_id = ?';
  db.transaction(() => {
    db.prepare(
      `DELETE FROM panel_queue_items
       WHERE volume_id IN (${volumeIds})
          OR queue_id IN (SELECT id FROM panel_queue WHERE series_id = ?)`,
    ).run(id, id);
    db.prepare('DELETE FROM panel_queue WHERE series_id = ?').run(id);
    db.prepare(`DELETE FROM panel_data WHERE volume_id IN (${volumeIds})`).run(id);
    db.prepare(`DELETE FROM reading_progress WHERE volume_id IN (${volumeIds})`).run(id);
    db.prepare('DELETE FROM volumes WHERE series_id = ?').run(id);
    db.prepare('DELETE FROM series WHERE id = ?').run(id);
  })();
}

export function getVolume(id: number | string): Volume | undefined {
  return getDb()
    .prepare(
      'SELECT id, series_id, title, filename, volume_number, page_count, format FROM volumes WHERE id = ?',
    )
    .get(id) as Volume | undefined;
}

export function getVolumesBySeries(seriesId: number | string): Volume[] {
  return getDb()
    .prepare(
      'SELECT id, series_id, title, filename, volume_number, page_count, format FROM volumes WHERE series_id = ? ORDER BY volume_number',
    )
    .all(seriesId) as Volume[];
}

export function getProfile(id: number | string): Profile | undefined {
  return getDb().prepare('SELECT * FROM profiles WHERE id = ?').get(id) as Profile | undefined;
}

/** The few columns the library page needs from every volume, in reading order. */
export function getLibraryVolumes(): LibraryVolume[] {
  return getDb()
    .prepare(
      'SELECT id, series_id, volume_number, page_count, created_at FROM volumes ORDER BY series_id, volume_number',
    )
    .all() as LibraryVolume[];
}

/** Everything a profile has read, most recent first. */
export function getProgressForProfile(profileId: number | string): ProgressEntryWithSeries[] {
  return getDb()
    .prepare(
      `SELECT rp.*, v.title as volume_title, v.volume_number, v.page_count, v.series_id, s.title as series_title, s.kind as series_kind
       FROM reading_progress rp
       JOIN volumes v ON rp.volume_id = v.id
       JOIN series s ON v.series_id = s.id
       WHERE rp.profile_id = ?
       ORDER BY rp.updated_at DESC`,
    )
    .all(profileId) as ProgressEntryWithSeries[];
}
