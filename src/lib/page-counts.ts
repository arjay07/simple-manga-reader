import fs from 'fs';
import path from 'path';
import { getDb } from './db';
import { openPageSource } from './page-source';
import { getMangaDir } from './settings';
import type { Format } from '@/types';

/**
 * Fills in `page_count` for volumes someone has read but that were never
 * counted, so they can show progress and count as finished. Runs in the
 * background after boot, one file at a time; volumes opened later get their
 * count from the reader. A file that can't be read is skipped until next boot.
 */
export async function backfillReadPageCounts(): Promise<number> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT v.id, v.filename, v.format, s.folder_name
       FROM volumes v
       JOIN series s ON s.id = v.series_id
       WHERE v.page_count IS NULL
         AND EXISTS (SELECT 1 FROM reading_progress rp WHERE rp.volume_id = v.id)`,
    )
    .all() as { id: number; filename: string; format: Format; folder_name: string }[];
  const save = db.prepare('UPDATE volumes SET page_count = ? WHERE id = ? AND page_count IS NULL');

  let counted = 0;
  for (const row of rows) {
    // Counting a PDF is synchronous, so let waiting requests through in between.
    await new Promise((resolve) => setTimeout(resolve, 50));
    try {
      const filePath = path.join(getMangaDir(), row.folder_name, row.filename);
      if (!fs.existsSync(filePath)) continue;
      const source = openPageSource(filePath, row.format);
      try {
        const pages = await source.countPages();
        if (pages > 0) counted += save.run(pages, row.id).changes;
      } finally {
        await source.close();
      }
    } catch (error) {
      console.warn(`Could not count pages in ${row.filename}:`, error);
    }
  }
  return counted;
}
