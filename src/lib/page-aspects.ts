import fs from 'fs';
import path from 'path';
import { getDb } from './db';
import { openPageSource } from './page-source';
import { getMangaDir } from './settings';
import type { Format } from '@/types';

/**
 * Fills in `panel_data.page_aspect` for pages detected before it was recorded,
 * so two-page spreads get the right reading order without a new detection run.
 * Runs in the background after boot, one file at a time. Until a page is
 * measured it is ordered as a single page. A file that can't be read is skipped
 * until next boot.
 */
export async function backfillPageAspects(): Promise<number> {
  const db = getDb();
  const volumes = db
    .prepare(
      `SELECT v.id, v.filename, v.format, s.folder_name
       FROM volumes v
       JOIN series s ON s.id = v.series_id
       WHERE EXISTS (
         SELECT 1 FROM panel_data pd WHERE pd.volume_id = v.id AND pd.page_aspect IS NULL
       )`,
    )
    .all() as { id: number; filename: string; format: Format; folder_name: string }[];
  const save = db.prepare(
    `UPDATE panel_data SET page_aspect = ?
     WHERE volume_id = ? AND page_number = ? AND page_aspect IS NULL`,
  );
  const saveAll = db.transaction((volumeId: number, aspects: (number | null)[]) =>
    aspects.reduce<number>(
      (n, aspect, i) => (aspect === null ? n : n + save.run(aspect, volumeId, i + 1).changes),
      0,
    ),
  );

  let filled = 0;
  for (const volume of volumes) {
    // Reading a PDF is synchronous, so let waiting requests through in between.
    await new Promise((resolve) => setTimeout(resolve, 50));
    try {
      const filePath = path.join(getMangaDir(), volume.folder_name, volume.filename);
      if (!fs.existsSync(filePath)) continue;
      const source = openPageSource(filePath, volume.format);
      try {
        filled += saveAll(volume.id, await source.pageAspects());
      } finally {
        await source.close();
      }
    } catch (error) {
      console.warn(`Could not measure pages in ${volume.filename}:`, error);
    }
  }
  return filled;
}
